import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Badge, Confirm, Cover, Empty, Notice } from '@/components/ui';
import { useLocale } from '@/locales';
import { useAuth } from '@/features/auth/session';
import { filterArticles, type Summary } from './model';
import { writeArticle } from './api';
import { useArticles } from './queries';

const pageSize = 12;

export function ArticlesPage() {
  const { t, lang, category, date } = useLocale();
  const { client } = useAuth();
  const cache = useQueryClient();
  const query = useArticles();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const [confirmation, setConfirmation] = useState<Summary>();
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<{ key: string; positive: boolean }>();
  const term = params.get('q') ?? '';
  const type = params.get('status') ?? '';
  const group = params.get('category') ?? '';
  const sort = params.get('sort') ?? 'updated_at';
  const rows = query.data ?? [];
  const filtered = filterArticles(rows, term, type, group, sort);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(pages, Math.max(1, parseInt(params.get('page') ?? '1', 10) || 1));
  const categories = [...new Set(rows.map((row) => row.category))].sort((a, b) =>
    category(a).localeCompare(category(b), lang),
  );

  function filter(key: string, value: string) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (key !== 'page') next.delete('page');
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
  }

  async function change(row: Summary, remove = false) {
    if (pending) return;
    setPending(true);
    setNotice(undefined);
    try {
      await writeArticle(
        client,
        remove
          ? { remove: row }
          : { existing: row, status: row.status === 'draft' ? 'published' : 'draft' },
      );
      setNotice({ key: remove ? 'deleted' : 'saved', positive: true });
      setConfirmation(undefined);
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['articles'] }),
        cache.invalidateQueries({ queryKey: ['article'] }),
      ]);
    } catch (error) {
      setNotice({
        key: error instanceof Error ? error.message : remove ? 'deleteError' : 'publishError',
        positive: false,
      });
      setConfirmation(undefined);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="stack">
      <div className="page-intro">
        <h1>{t('articles')}</h1>
        <Link className="button primary" to="/admin/articles/new">
          <Plus size={18} />
          {t('create')}
        </Link>
      </div>
      {notice ? (
        <Notice message={notice.key} positive={notice.positive} />
      ) : (
        location.state?.notice && <Notice message={location.state.notice} positive />
      )}
      {query.isPending && <Notice message="loading" positive />}
      {query.isError && (
        <>
          <Notice message={query.error.message} />
          <button className="button fit" onClick={() => void query.refetch()}>
            {t('retry')}
          </button>
        </>
      )}
      {query.isSuccess && (
        <section className="panel">
          <div className="filters">
            <label className="search-field">
              <Search size={18} />
              <input
                aria-label={t('search')}
                placeholder={t('search')}
                value={term}
                onChange={(event) => filter('q', event.target.value)}
              />
            </label>
            <select
              aria-label={t('status')}
              value={type}
              onChange={(event) => filter('status', event.target.value)}
            >
              <option value="">{t('allStatuses')}</option>
              <option value="draft">{t('drafts')}</option>
              <option value="published">{t('published')}</option>
            </select>
            <select
              aria-label={t('category')}
              value={group}
              onChange={(event) => filter('category', event.target.value)}
            >
              <option value="">{t('allCategories')}</option>
              {categories.map((value) => (
                <option key={value} value={value}>
                  {category(value)}
                </option>
              ))}
            </select>
            <select
              aria-label={t('sort')}
              value={sort}
              onChange={(event) => filter('sort', event.target.value)}
            >
              <option value="updated_at">{t('updated')}</option>
              <option value="published_at">{t('publishedDate')}</option>
            </select>
          </div>
          {filtered.length ? (
            <>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      {[
                        'cover',
                        'title',
                        'category',
                        'status',
                        'updated',
                        'publishedDate',
                        'actions',
                      ].map((key) => (
                        <th scope="col" key={key}>
                          {t(key)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.slice((page - 1) * pageSize, page * pageSize).map((row) => (
                      <tr key={row.id}>
                        <td>
                          <Cover url={row.cover_image_url} compact />
                        </td>
                        <th scope="row">
                          <Link to={`/admin/articles/${row.id}/edit`}>
                            {(lang === 'en' ? row.title_en : row.title_fr) ||
                              row.title_fr ||
                              row.title_en}
                          </Link>
                        </th>
                        <td>{category(row.category)}</td>
                        <td>
                          <Badge status={row.status} />
                        </td>
                        <td>{date(row.updated_at)}</td>
                        <td>{date(row.published_at)}</td>
                        <td>
                          <div className="row table-actions">
                            <Link to={`/admin/articles/${row.id}/edit`}>{t('edit')}</Link>
                            <Link to={`/admin/articles/${row.id}/preview`}>{t('preview')}</Link>
                            <button disabled={pending} onClick={() => void change(row)}>
                              {t(row.status === 'draft' ? 'publish' : 'unpublish')}
                            </button>
                            <button
                              className="red-text"
                              disabled={pending}
                              onClick={() => setConfirmation(row)}
                            >
                              {t('delete')}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="pagination">
                <button
                  className="button"
                  disabled={page === 1}
                  onClick={() => filter('page', String(page - 1))}
                >
                  {t('previous')}
                </button>
                <span>
                  {t('page')} {page} / {pages}
                </span>
                <button
                  className="button"
                  disabled={page === pages}
                  onClick={() => filter('page', String(page + 1))}
                >
                  {t('next')}
                </button>
              </div>
            </>
          ) : (
            <Empty message={rows.length ? 'noMatches' : 'empty'} />
          )}
        </section>
      )}
      {confirmation && (
        <Confirm
          title="confirmDelete"
          action="delete"
          busy={pending}
          onCancel={() => setConfirmation(undefined)}
          onConfirm={() => void change(confirmation, true)}
        >
          <p>{t('deleteDetail')}</p>
        </Confirm>
      )}
    </div>
  );
}
