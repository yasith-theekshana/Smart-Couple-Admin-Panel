import { useState } from 'react';
import Markdown from 'react-markdown';
import { Cover } from '@/components/ui';
import { useLocale } from '@/locales';
import { httpsUrl, localized, type Form } from './model';

export function ArticleMarkdown({ value }: { value: string }) {
  return (
    <div className="markdown">
      <Markdown
        skipHtml
        disallowedElements={['img']}
        urlTransform={(url) => httpsUrl(url) ?? ''}
        components={{
          a: ({ href, children }) =>
            href ? (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            ) : (
              <span>{children}</span>
            ),
        }}
      >
        {value}
      </Markdown>
    </div>
  );
}

export function Reader({ article, coverPreview }: { article: Form; coverPreview?: string }) {
  const [language, setLanguage] = useState<'fr' | 'en'>('fr');
  const { t, category } = useLocale();
  return (
    <section className="panel reader">
      <header className="reader-controls">
        <h2>{t('preview')}</h2>
        <label>
          {t('contentLanguage')}
          <select
            value={language}
            onChange={(event) => setLanguage(event.target.value === 'en' ? 'en' : 'fr')}
          >
            <option value="fr">{t('french')}</option>
            <option value="en">{t('english')}</option>
          </select>
        </label>
      </header>
      <article lang={language} className="reader-body">
        {coverPreview ? (
          <div className="cover">
            <img src={coverPreview} alt="" />
          </div>
        ) : (
          article.cover_image_url &&
          httpsUrl(article.cover_image_url.trim()) && <Cover url={article.cover_image_url.trim()} />
        )}
        {article.category && <span className="reader-category">{category(article.category)}</span>}
        <h2>{localized(article, 'title', language) || t('title')}</h2>
        {localized(article, 'summary', language) && (
          <p className="reader-summary">{localized(article, 'summary', language)}</p>
        )}
        <ArticleMarkdown value={localized(article, 'content', language)} />
      </article>
    </section>
  );
}
