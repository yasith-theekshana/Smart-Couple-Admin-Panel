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
  { name: 'heading', icon: Heading, insert: (text: string) => '## ' + text },
  { name: 'bold', icon: Bold, insert: (text: string) => '**' + text + '**' },
  { name: 'italic', icon: Italic, insert: (text: string) => '*' + text + '*' },
  {
    name: 'list',
    icon: List,
    insert: (text: string) =>
      text
        .split('\n')
        .map((line) => '- ' + line)
        .join('\n'),
  },
  {
    name: 'quote',
    icon: Quote,
    insert: (text: string) =>
      text
        .split('\n')
        .map((line) => '> ' + line)
        .join('\n'),
  },
  { name: 'link', icon: Link2, insert: (text: string) => '[' + text + '](https://)' },
] satisfies { name: Message; icon: typeof Bold; insert: (text: string) => string }[];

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
      parsed.error.issues.forEach((issue, index) =>
        setError(issue.path[0] as Field, { message: issue.message }, { shouldFocus: index === 0 }),
      );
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
            {formats.map(({ name: tool, icon: Icon, insert }) => (
              <button
                key={tool}
                type="button"
                className="icon-button"
                aria-label={t(tool)}
                title={t(tool)}
                onClick={() => {
                  const area = document.getElementById(id) as HTMLTextAreaElement;
                  const start = area.selectionStart;
                  const end = area.selectionEnd;
                  const replacement = insert(area.value.slice(start, end));
                  setValue(name, area.value.slice(0, start) + replacement + area.value.slice(end), {
                    shouldDirty: true,
                  });
                  requestAnimationFrame(() => {
                    area.focus();
                    area.setSelectionRange(start, start + replacement.length);
                  });
                }}
              >
                <Icon size={17} />
              </button>
            ))}
          </div>
        )}
        {multiline ? (
          <textarea {...attributes} rows={markdown ? 10 : 3} />
        ) : (
          <input
            {...attributes}
            type="text"
            list={name === 'category' ? 'article-categories' : undefined}
          />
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
          <datalist id="article-categories">
            {[
              ...new Set([
                ...Object.keys(knownCategories),
                ...(categories.data ?? []).map((row) => row.category),
              ]),
            ].map((value) => (
              <option key={value} value={value}>
                {category(value)}
              </option>
            ))}
          </datalist>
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
