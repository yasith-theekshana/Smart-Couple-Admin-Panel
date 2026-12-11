import { useEffect, useRef, useState } from 'react';
import { useBlocker, useBeforeUnload, useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Bold, Heading, Italic, Link2, List, Quote } from 'lucide-react';
import { useAuth } from '@/features/auth/session';
import { Confirm, Notice } from '@/components/ui';
import { useLocale, type Message } from '@/locales';
import { writeArticle } from './api';
import { acceptedCoverTypes, coverFileError, uploadCover } from './cover-upload';
import {
  articleLanguage,
  articleSchemaFor,
  emptyForm,
  knownCategories,
  limits,
  selectedContent,
  toForm,
  type Article,
  type ArticleLanguage,
  type Field,
  type Form,
  type Status,
} from './model';
import { Reader } from './preview';
import { useArticle, useArticles } from './queries';

const formats = [
  { name: 'heading', icon: Heading, prefix: '## ' },
  { name: 'bold', icon: Bold, prefix: '**', suffix: '**' },
  { name: 'italic', icon: Italic, prefix: '*', suffix: '*' },
  { name: 'list', icon: List, prefix: '- ' },
  { name: 'quote', icon: Quote, prefix: '"', suffix: '"' },
  { name: 'link', icon: Link2, prefix: '[', suffix: '](https://)' },
] satisfies { name: Message; icon: typeof Bold; prefix: string; suffix?: string }[];

function formatSelection(area: HTMLTextAreaElement, format: (typeof formats)[number]) {
  const { value } = area;
  let { selectionStart: start, selectionEnd: end } = area;
  const { name, prefix, suffix } = format;
  if (suffix === undefined) {
    if (end > start && value[end - 1] === '\n') end--;
    start = start === 0 ? 0 : value.lastIndexOf('\n', start - 1) + 1;
    const nextLine = value.indexOf('\n', end);
    end = nextLine === -1 ? value.length : nextLine;
  }
  if (name === 'bold' || name === 'italic' || name === 'quote') {
    const selection = value.slice(start, end);
    const trimmed = selection.trim();
    if (trimmed) {
      start += selection.indexOf(trimmed);
      end = start + trimmed.length;
    }
  }
  const selected = value.slice(start, end);
  if (name === 'quote' && value[start - 1] === prefix && value[end] === suffix) {
    return {
      value: value.slice(0, start - 1) + selected + value.slice(end + 1),
      start: start - 1,
      end: end - 1,
    };
  }
  const replacement =
    suffix === undefined
      ? selected
          .split('\n')
          .map((line) => prefix + line)
          .join('\n')
      : prefix + selected + suffix;
  const textStart = start + prefix.length;
  const textEnd = start + replacement.length - (suffix?.length ?? 0);
  const urlStart = textEnd + ']('.length;
  return {
    value: value.slice(0, start) + replacement + value.slice(end),
    start: name === 'link' && selected ? urlStart : textStart,
    end: name === 'link' && selected ? urlStart + 'https://'.length : textEnd,
  };
}

export function EditorPage({
  editing = false,
  preview = false,
}: {
  editing?: boolean;
  preview?: boolean;
}) {
  const { id } = useParams();
  const query = useArticle(editing || preview ? (id ?? '') : '');
  if (!editing && !preview) return <Editor key="new" />;
  if (query.isPending) return <Notice message="loading" positive />;
  if (!query.data)
    return (
      <>
        <Notice message={query.error?.message ?? 'loadError'} />
        <Retry onRetry={() => void query.refetch()} />
      </>
    );
  return preview ? (
    <Reader article={toForm(query.data)} />
  ) : (
    <Editor
      key={query.data.id}
      article={query.data}
      reload={async () => (await query.refetch()).data}
    />
  );
}
function Retry({ onRetry }: { onRetry: () => void }) {
  return (
    <button className="button" type="button" onClick={onRetry}>
      {useLocale().t('retry')}
    </button>
  );
}
function Editor({
  article,
  reload,
}: {
  article?: Article;
  reload?: () => Promise<Article | undefined>;
}) {
  const { t, category } = useLocale();
  const { client } = useAuth();
  const cache = useQueryClient();
  const navigate = useNavigate();
  const categories = useArticles();
  const [existing, setExisting] = useState(article);
  const [customCategory, setCustomCategory] = useState(false);
  const [message, setMessage] = useState('');
  const [coverFile, setCoverFile] = useState<File>();
  const [coverIssue, setCoverIssue] = useState<string>();
  const [coverPreview, setCoverPreview] = useState<string>();
  const uploadedCover = useRef<{ file: File; url: string }>(undefined);
  const allowLeave = useRef(false);
  const {
    register,
    watch,
    reset,
    handleSubmit,
    setError,
    clearErrors,
    setValue,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<Form & { language: ArticleLanguage }>({
    defaultValues: article
      ? { ...toForm(article), language: articleLanguage(toForm(article)) }
      : { ...emptyForm, language: 'fr' },
  });
  const values = watch();
  const language = values.language;
  const categoryOptions = [
    ...new Set([
      ...Object.keys(knownCategories),
      ...(categories.data ?? []).map((row) => row.category),
      existing?.category ?? '',
    ]),
  ]
    .filter(Boolean)
    .sort((a, b) => category(a).localeCompare(category(b)));
  useEffect(() => {
    if (!coverFile) return;
    const url = URL.createObjectURL(coverFile);
    setCoverPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [coverFile]);
  const hasChanges = isDirty || !!coverFile;
  const blocker = useBlocker(() => hasChanges && !allowLeave.current);
  useBeforeUnload((event) => {
    if (hasChanges && !allowLeave.current) {
      event.preventDefault();
      event.returnValue = '';
    }
  });
  const submit = handleSubmit(async (form, event) => {
    setMessage('');
    if (coverIssue) return;
    const parsed = articleSchemaFor(form.language).safeParse(selectedContent(form, form.language));
    if (!parsed.success) {
      parsed.error.issues.forEach((issue, index) => {
        const name = issue.path[0] as Field;
        const focusCategory = index === 0 && name === 'category' && !customCategory;
        setError(name, { message: issue.message }, { shouldFocus: index === 0 && !focusCategory });
        if (focusCategory) document.getElementById('article-category')?.focus();
      });
      return;
    }
    try {
      const submitter = (event?.nativeEvent as SubmitEvent | undefined)?.submitter as
        HTMLButtonElement | null | undefined;
      const status: Status =
        submitter?.value === 'published' ? 'published' : (existing?.status ?? 'draft');
      if (coverFile && uploadedCover.current?.file !== coverFile) {
        uploadedCover.current = { file: coverFile, url: await uploadCover(client, coverFile) };
      }
      const coverUrl = coverFile ? uploadedCover.current?.url : parsed.data.cover_image_url;
      await writeArticle(client, {
        form: { ...parsed.data, cover_image_url: coverUrl ?? '' },
        status,
        existing,
      });
      allowLeave.current = true;
      reset(form);
      void cache.invalidateQueries({ queryKey: ['articles'] });
      void cache.invalidateQueries({ queryKey: ['article'] });
      void navigate('/admin/articles', { state: { notice: 'saved' } });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'saveError');
    }
  });

  function field(name: Field, label: Message, multiline = false) {
    const input = register(name);
    const id = 'article-' + name;
    const markdown = name.startsWith('content_');
    const attributes = {
      id,
      ...input,
      'aria-invalid': !!errors[name],
      'aria-describedby': errors[name] ? id + '-error' : undefined,
    };
    return (
      <div className="field">
        <label htmlFor={id}>
          {t(label)} <small>{limits[name].toLocaleString()}</small>
        </label>
        {markdown && (
          <div className="toolbar">
            {formats.map((format) => (
              <button
                key={format.name}
                type="button"
                className="icon-button"
                aria-label={t(format.name)}
                title={t(format.name)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={(event) => {
                  const area = event.currentTarget.closest('.field')?.querySelector('textarea');
                  if (!area) return;
                  const edit = formatSelection(area, format);
                  setValue(name, edit.value, { shouldDirty: true, shouldTouch: true });
                  area.focus();
                  area.setSelectionRange(edit.start, edit.end);
                }}
              >
                <format.icon size={17} />
              </button>
            ))}
          </div>
        )}
        {multiline ? (
          <textarea {...attributes} rows={markdown ? 10 : 3} />
        ) : name === 'category' ? (
          <>
            <select
              id={id}
              aria-invalid={!customCategory && !!errors[name]}
              aria-describedby={!customCategory ? attributes['aria-describedby'] : undefined}
              value={
                customCategory ? 'custom' : values.category ? `category:${values.category}` : ''
              }
              onChange={(event) => {
                const choice = event.currentTarget.value;
                setCustomCategory(choice === 'custom');
                clearErrors(name);
                setValue(name, choice === 'custom' ? '' : choice.slice('category:'.length), {
                  shouldDirty: true,
                });
              }}
            >
              <option value="" disabled>
                {t('selectCategory')}
              </option>
              {categoryOptions.map((value) => (
                <option key={value} value={`category:${value}`}>
                  {category(value)}
                </option>
              ))}
              <option value="custom">{t('addCategory')}</option>
            </select>
            {customCategory && (
              <label>
                {t('newCategory')}
                <input {...attributes} id={id + '-custom'} maxLength={limits.category} />
              </label>
            )}
          </>
        ) : (
          <input {...attributes} type="text" />
        )}
        {errors[name]?.message && (
          <span id={id + '-error'} className="field-error" role="alert">
            {t(errors[name].message)}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="editor-grid">
      <form className="stack editor-form" onSubmit={submit} noValidate>
        {message && <Notice message={message} />}
        {message === 'conflict' && reload && (
          <button
            type="button"
            className="button"
            onClick={async () => {
              const latest = await reload();
              if (latest) {
                setExisting(latest);
                setCoverFile(undefined);
                setCoverIssue(undefined);
                setCustomCategory(false);
                const loaded = toForm(latest);
                reset({ ...loaded, language: articleLanguage(loaded) });
                setMessage('');
              }
            }}
          >
            {t('reload')}
          </button>
        )}
        <section className="panel section stack">
          <label>
            {t('articleLanguage')}
            <select {...register('language', { onChange: () => clearErrors() })}>
              <option value="fr">{t('french')}</option>
              <option value="en">{t('english')}</option>
              <option value="both">{t('bothLanguages')}</option>
              {existing && articleLanguage(toForm(existing)) === 'legacy' && (
                <option value="legacy">{t('existingTranslation')}</option>
              )}
            </select>
          </label>
          <p className="muted">
            {t(language === 'legacy' ? 'existingTranslationHelp' : 'articleLanguageHelp')}
          </p>
        </section>
        {language !== 'en' && (
          <section className="panel section stack">
            <h2>{t('frenchContent')}</h2>
            {field('title_fr', 'title')}
            {field('summary_fr', 'summary', true)}
            {field('content_fr', 'content', true)}
          </section>
        )}
        {language !== 'fr' && (
          <section className="panel section stack">
            <h2>{t('englishContent')}</h2>
            {field('title_en', 'title')}
            {field('summary_en', 'summary', true)}
            {field('content_en', 'content', true)}
          </section>
        )}
        <section className="panel section stack">
          <h2>{t('metadata')}</h2>
          {field('category', 'category')}
          <label>
            {t('coverUpload')}
            <input
              type="file"
              accept={acceptedCoverTypes}
              disabled={isSubmitting}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = '';
                if (!file) return;
                const issue = coverFileError(file);
                setCoverIssue(issue);
                if (!issue) setCoverFile(file);
              }}
            />
          </label>
          <p className="muted">{coverFile?.name ?? t('coverUploadHelp')}</p>
          {coverIssue && <Notice message={coverIssue} />}
          {(coverFile || values.cover_image_url || coverIssue) && (
            <button
              className="button fit"
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                setCoverFile(undefined);
                setCoverIssue(undefined);
                setValue('cover_image_url', '', { shouldDirty: true });
              }}
            >
              {t('removeCover')}
            </button>
          )}
        </section>
        <div className="row editor-actions">
          <button className="button primary" disabled={isSubmitting} type="submit">
            {t(existing?.status === 'published' ? 'saveChanges' : 'saveDraft')}
          </button>
          {existing?.status !== 'published' && (
            <button className="button" disabled={isSubmitting} type="submit" value="published">
              {t('publish')}
            </button>
          )}
        </div>
      </form>
      <div className="editor-preview">
        <Reader
          article={selectedContent(values, language)}
          coverPreview={coverFile ? coverPreview : undefined}
        />
      </div>
      {blocker.state === 'blocked' && (
        <Confirm
          title="unsaved"
          action="leave"
          cancel="stay"
          onCancel={blocker.reset}
          onConfirm={blocker.proceed}
        />
      )}
    </div>
  );
}
