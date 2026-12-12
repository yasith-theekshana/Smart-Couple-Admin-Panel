import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useBeforeUnload, useBlocker, useParams } from 'react-router-dom';
import { Confirm, Empty, Notice, Brand } from '@/components/ui';
import { useLocale, LanguageSelect } from '@/locales';
import { useAuth } from '@/features/auth/session';
import { ArticleMarkdown } from '@/features/articles/preview';
import { client as publicClient } from '@/lib/supabase';
import { operationError } from './data';
import {
  languageValue,
  localDateTime,
  rpc,
  type Announcement,
  type Legal,
  type PublishedLegal,
} from './data';
import { Paging, pageSize } from './metrics';
import { legalDraft } from './legal-drafts';

type Content = Announcement | Legal;
type Table = 'app_announcements' | 'app_legal_versions';
const kinds = {
  app_announcements: ['general', 'update', 'important', 'feature'],
  app_legal_versions: ['privacy', 'terms'],
};
const isLegal = (row: Content): row is Legal => 'version' in row;
function nullable(v: FormDataEntryValue | null) {
  return String(v ?? '').trim() || null;
}

export function ContentPage({ legal = false }: { legal?: boolean }) {
  const { t, date, lang } = useLocale();
  const { client, session } = useAuth();
  const cache = useQueryClient();
  const table: Table = legal ? 'app_legal_versions' : 'app_announcements';
  const [filters, update] = useState({
    term: '',
    kind: '',
    status: '',
    sort: 'updated_at',
    descending: true,
    page: 0,
  });
  const set = <K extends keyof typeof filters>(key: K, value: (typeof filters)[K]) =>
    update((f) => ({ ...f, page: 0, [key]: value }));
  const [editing, setEditing] = useState<{ row?: Content; revision?: boolean }>();
  const [preview, setPreview] = useState<Content>();
  const [removing, setRemoving] = useState<Content>();
  const [message, show] = useState('');
  const [busy, busying] = useState(false);
  const q = useQuery({
    queryKey: ['operations', session?.user.id, table, filters],
    retry: false,
    queryFn: async ({ signal }) => {
      const columns = legal
        ? 'id,kind,version,title_fr,title_en,content_fr,content_en,effective_on,status,updated_at'
        : 'id,kind,title_fr,title_en,message_fr,message_en,status,starts_at,expires_at,created_at,updated_at';
      let query = client.from(table).select(columns, { count: 'exact' });
      if (filters.kind) query = query.eq('kind', filters.kind);
      if (filters.status === 'expired')
        query = query.eq('status', 'published').lt('expires_at', new Date().toISOString());
      else if (filters.status) query = query.eq('status', filters.status);
      // The search term is escaped as a PostgREST quoted filter value.
      const term = filters.term.trim().replaceAll('\\', '\\\\').replaceAll('"', '\\"');
      if (term) query = query.or(`title_fr.ilike."%${term}%",title_en.ilike."%${term}%"`);
      const { data, count, error } = await query
        .order(filters.sort, { ascending: !filters.descending })
        .order('id')
        .range(filters.page * pageSize, (filters.page + 1) * pageSize - 1)
        .abortSignal(signal);
      if (error) throw new Error(operationError(error));
      return { rows: data as unknown as Content[], total: count ?? 0 };
    },
  });
  async function change(row: Content, payload: Record<string, unknown> | null) {
    busying(true);
    show('');
    try {
      if (!payload && isLegal(row)) {
        const removed = await rpc<boolean>(client, 'remove_legal_version', {
          p_id: row.id,
          p_updated_at: row.updated_at,
        });
        if (!removed) throw new Error('conflict');
        await cache.invalidateQueries({ queryKey: ['public-legal'] });
      } else {
        const operation = payload ? client.from(table).update(payload) : client.from(table).delete();
        const { error } = await operation
          .eq('id', row.id)
          .eq('updated_at', row.updated_at)
          .select('id')
          .single();
        if (error) throw new Error(operationError(error));
      }
      if (!payload && filters.page > 0 && q.data?.rows.length === 1) {
        update((current) => current === filters ? { ...current, page: current.page - 1 } : current);
      }
      await cache.invalidateQueries({ queryKey: ['operations'] });
      show('saved');
    } catch (error) {
      const key = error instanceof Error ? error.message : 'saveError';
      show(!payload && isLegal(row) && key === 'operationsMigration' ? 'legalRemovalMigration' : key);
    } finally {
      busying(false);
      setRemoving(undefined);
    }
  }
  if (editing)
    return (
      <ContentEditor
        table={table}
        row={editing.row}
        revision={editing.revision}
        close={() => setEditing(undefined)}
      />
    );
  if (preview)
    return (
      <section className="panel section stack">
        <button className="button fit" onClick={() => setPreview(undefined)}>
          {t('back')}
        </button>
        <ContentPreview row={preview} />
      </section>
    );
  return (
    <div className="stack">
      <div className="row">
        <button className="button primary" onClick={() => setEditing({})}>
          {t(legal ? 'createLegal' : 'createAnnouncement')}
        </button>
        {legal && (
          <>
            <Link className="button" to="/legal/privacy">
              {t('privacy')}
            </Link>
            <Link className="button" to="/legal/terms">
              {t('terms')}
            </Link>
          </>
        )}
      </div>
      {message && <Notice message={message} positive={message === 'saved'} />}
      <section className="panel">
        <div className="filters">
          <label>
            {t('search')}
            <input
              maxLength={160}
              value={filters.term}
              onChange={(e) => set('term', e.target.value)}
            />
          </label>
          <label>
            {t('contentType')}
            <select value={filters.kind} onChange={(e) => set('kind', e.target.value)}>
              <option value="">{t('allTypes')}</option>
              {kinds[table].map((k) => (
                <option key={k} value={k}>
                  {t(k)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('status')}
            <select value={filters.status} onChange={(e) => set('status', e.target.value)}>
              <option value="">{t('allStatuses')}</option>
              <option value="draft">{t('draft')}</option>
              <option value="published">{t('published')}</option>
              {!legal && <option value="expired">{t('expiredAnnouncement')}</option>}
            </select>
          </label>
          <label>
            {t('sort')}
            <select value={filters.sort} onChange={(e) => set('sort', e.target.value)}>
              <option value="updated_at">{t('updated')}</option>
              <option value={legal ? 'effective_on' : 'starts_at'}>
                {t(legal ? 'effectiveOn' : 'startsAt')}
              </option>
              {!legal && <option value="created_at">{t('registeredAt')}</option>}
            </select>
          </label>
          <button className="button" onClick={() => set('descending', !filters.descending)}>
            {t(filters.descending ? 'newest' : 'oldest')}
          </button>
        </div>
        {q.isPending && <Notice message="loading" positive />}
        {q.isError && <Notice message={q.error.message} />}
        {q.data && (
          <>
            {!q.data.rows.length ? (
              <Empty message="noMatches" />
            ) : (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      {[
                        'title',
                        'contentType',
                        'status',
                        ...(legal
                          ? ['documentVersion', 'effectiveOn']
                          : ['startsAt', 'expiresAt', 'registeredAt']),
                        'updated',
                        'actions',
                      ].map((key) => (
                        <th key={key}>{t(key)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {q.data.rows.map((row) => (
                      <tr key={row.id}>
                        <td>{languageValue(row.title_fr, row.title_en, lang)}</td>
                        <td>{t(row.kind)}</td>
                        <td>{t(row.status)}</td>
                        {isLegal(row) ? (
                          <>
                            <td>{row.version}</td>
                            <td>{row.effective_on}</td>
                          </>
                        ) : (
                          <>
                            <td>{date(row.starts_at)}</td>
                            <td>{date(row.expires_at)}</td>
                            <td>{date(row.created_at)}</td>
                          </>
                        )}
                        <td>{date(row.updated_at)}</td>
                        <td>
                          <div className="row table-actions">
                            <button onClick={() => setPreview(row)}>{t('preview')}</button>
                            {(!isLegal(row) || row.status === 'draft') && (
                              <button onClick={() => setEditing({ row })}>{t('edit')}</button>
                            )}
                            {isLegal(row) && row.status === 'published' && (
                              <button onClick={() => setEditing({ row, revision: true })}>
                                {t('newRevision')}
                              </button>
                            )}
                            {!isLegal(row) && (
                              <button
                                disabled={busy}
                                onClick={() =>
                                  void change(row, {
                                    status: row.status === 'draft' ? 'published' : 'draft',
                                  })
                                }
                              >
                                {t(row.status === 'draft' ? 'publish' : 'unpublish')}
                              </button>
                            )}
                            <button
                              disabled={busy}
                              className="red-text"
                              onClick={() => setRemoving(row)}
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
            )}
            <Paging page={filters.page} total={q.data.total} setPage={(p) => set('page', p)} />
          </>
        )}
      </section>
      {removing && (
        <Confirm
          title={isLegal(removing)
            ? removing.status === 'published' ? 'deletePublishedLegal' : 'deleteLegalDraft'
            : 'deleteAnnouncement'}
          action="delete"
          busy={busy}
          onCancel={() => setRemoving(undefined)}
          onConfirm={() => void change(removing, null)}
        >
          {isLegal(removing) && removing.status === 'published' && (
            <p>{t('deletePublishedLegalDetail')}</p>
          )}
        </Confirm>
      )}
    </div>
  );
}

function ContentPreview({ row }: { row: Content | PublishedLegal }) {
  const { lang, t } = useLocale();
  return (
    <article className="reader-body stack">
      <h2>{languageValue(row.title_fr, row.title_en, lang)}</h2>
      {'version' in row ? (
        <p>
          {t('documentVersion')} {row.version} · {t('effectiveOn')} {row.effective_on}
        </p>
      ) : null}
      {'content_fr' in row ? (
        <ArticleMarkdown value={languageValue(row.content_fr, row.content_en, lang)} />
      ) : (
        <p>{languageValue(row.message_fr, row.message_en, lang)}</p>
      )}
    </article>
  );
}
function initial(table: Table, row?: Content, revision?: boolean) {
  return {
    kind: row?.kind ?? kinds[table][0],
    title_fr: row?.title_fr ?? '',
    title_en: row?.title_en ?? '',
    status: row?.status ?? 'draft',
    body_fr: row ? (isLegal(row) ? row.content_fr : row.message_fr) : '',
    body_en: row ? ((isLegal(row) ? row.content_en : row.message_en) ?? '') : '',
    version: row && isLegal(row) && !revision ? row.version : '',
    effective: row && isLegal(row) && !revision ? row.effective_on : '',
    starts:
      row && !isLegal(row) ? localDateTime(row.starts_at) : localDateTime(new Date().toISOString()),
    expires: row && !isLegal(row) && row.expires_at ? localDateTime(row.expires_at) : '',
  };
}
function ContentEditor({
  table,
  row,
  revision,
  close,
}: {
  table: Table;
  row?: Content;
  revision?: boolean;
  close: () => void;
}) {
  const { t, lang } = useLocale();
  const { client } = useAuth();
  const cache = useQueryClient();
  const legal = table === 'app_legal_versions';
  const existing = revision ? undefined : row;
  const [form, setForm] = useState(() => initial(table, row, revision));
  const [message, show] = useState('');
  const [preview, showPreview] = useState(false);
  const [busy, busying] = useState(false);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [dirty, setDirty] = useState(false);
  const blocker = useBlocker(dirty);
  useBeforeUnload((event) => {
    if (dirty) event.preventDefault();
  });
  function set(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
  }
  async function save(publish: boolean) {
    show('');
    if (!form.title_fr.trim() || !form.body_fr.trim()) {
      show('required');
      return;
    }
    const shared = {
      kind: form.kind,
      title_fr: form.title_fr.trim(),
      title_en: nullable(form.title_en),
      status: publish ? 'published' : 'draft',
    };
    let payload: Record<string, unknown>;
    if (legal) {
      if (!/^\d+(\.\d+){0,2}$/.test(form.version) || form.version.length > 24 || !form.effective) {
        show('invalidLegal');
        return;
      }
      payload = {
        ...shared,
        version: form.version,
        effective_on: form.effective,
        content_fr: form.body_fr.trim(),
        content_en: nullable(form.body_en),
      };
    } else {
      const start = new Date(form.starts),
        end = form.expires ? new Date(form.expires) : null;
      if (!Number.isFinite(+start) || (end && (!Number.isFinite(+end) || end <= start))) {
        show('invalidDates');
        return;
      }
      payload = {
        ...shared,
        starts_at: start.toISOString(),
        expires_at: end?.toISOString() ?? null,
        message_fr: form.body_fr.trim(),
        message_en: nullable(form.body_en),
      };
    }
    busying(true);
    try {
      const query = existing
        ? client
            .from(table)
            .update(payload)
            .eq('id', existing.id)
            .eq('updated_at', existing.updated_at)
        : client.from(table).insert(payload);
      const { error } = await query.select('id').single();
      if (error) {
        if (legal && error.code === '23505') throw new Error('duplicateLegalVersion');
        throw new Error(operationError(error, legal ? 'legalSaveError' : 'operationsError'));
      }
      setDirty(false);
      await cache.invalidateQueries({ queryKey: ['operations'] });
      await cache.invalidateQueries({ queryKey: ['public-legal'] });
      close();
    } catch (error) {
      show(error instanceof Error ? error.message : legal ? 'legalSaveError' : 'operationsError');
    } finally {
      busying(false);
      setConfirmPublish(false);
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const publish = button?.value === 'publish' || (!legal && form.status === 'published');
    if (legal && publish) setConfirmPublish(true);
    else void save(publish);
  }
  return (
    <form className="stack panel section" onSubmit={submit}>
      <div className="row">
        <button
          className="button"
          type="button"
          onClick={() => (dirty ? setConfirmClose(true) : close())}
        >
          {t('back')}
        </button>
        {legal && !existing && !revision && (
          <button
            className="button"
            type="button"
            onClick={() => {
              const draft = legalDraft(form.kind);
              setForm((f) => ({ ...f, ...draft }));
              setDirty(true);
            }}
          >
            {t('starterDraft')}
          </button>
        )}
      </div>
      {message && <Notice message={message} />}
      <label>
        {t('contentType')}
        <select
          value={form.kind}
          disabled={!!revision}
          onChange={(e) => set('kind', e.target.value)}
        >
          {kinds[table].map((k) => (
            <option key={k} value={k}>
              {t(k)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t('frenchContent')} · {t('title')}
        <input
          required
          maxLength={160}
          value={form.title_fr}
          onChange={(e) => set('title_fr', e.target.value)}
        />
      </label>
      <label>
        {t('frenchContent')} · {t(legal ? 'content' : 'message')}
        <textarea
          required
          maxLength={legal ? 50000 : 10000}
          rows={8}
          value={form.body_fr}
          onChange={(e) => set('body_fr', e.target.value)}
        />
      </label>
      <label>
        {t('englishContent')} · {t('title')}
        <input
          maxLength={160}
          value={form.title_en}
          onChange={(e) => set('title_en', e.target.value)}
        />
      </label>
      <label>
        {t('englishContent')} · {t(legal ? 'content' : 'message')}
        <textarea
          maxLength={legal ? 50000 : 10000}
          rows={8}
          value={form.body_en}
          onChange={(e) => set('body_en', e.target.value)}
        />
      </label>
      {legal ? (
        <>
          <label>
            {t('documentVersion')}
            <input
              required
              maxLength={24}
              value={form.version}
              onChange={(e) => set('version', e.target.value)}
            />
          </label>
          <label>
            {t('effectiveOn')}
            <input
              required
              type="date"
              value={form.effective}
              onChange={(e) => set('effective', e.target.value)}
            />
          </label>
        </>
      ) : (
        <>
          <label>
            {t('startsAt')}
            <input
              required
              type="datetime-local"
              value={form.starts}
              onChange={(e) => set('starts', e.target.value)}
            />
          </label>
          <label>
            {t('expiresAt')}
            <input
              type="datetime-local"
              value={form.expires}
              onChange={(e) => set('expires', e.target.value)}
            />
          </label>
          <label>
            {t('status')}
            <select value={form.status} onChange={(e) => set('status', e.target.value)}>
              <option value="draft">{t('draft')}</option>
              <option value="published">{t('published')}</option>
            </select>
          </label>
        </>
      )}
      <div className="row">
        <button type="button" className="button" onClick={() => showPreview(!preview)}>
          {t('preview')}
        </button>
        <button className="button primary" disabled={busy}>
          {t(form.status === 'published' && !legal ? 'saveChanges' : 'saveDraft')}
        </button>
        {legal && (
          <button className="button" value="publish" disabled={busy}>
            {t('publish')}
          </button>
        )}
      </div>
      {preview && (
        <section className="reader-body">
          <h2>{languageValue(form.title_fr, form.title_en, lang)}</h2>
          {legal ? (
            <ArticleMarkdown value={languageValue(form.body_fr, form.body_en, lang)} />
          ) : (
            <p>{languageValue(form.body_fr, form.body_en, lang)}</p>
          )}
        </section>
      )}
      {confirmPublish && (
        <Confirm
          title="reviewLegal"
          action="publish"
          busy={busy}
          onCancel={() => setConfirmPublish(false)}
          onConfirm={() => void save(true)}
        />
      )}
      {confirmClose && (
        <Confirm
          title="unsaved"
          action="leave"
          cancel="stay"
          onCancel={() => setConfirmClose(false)}
          onConfirm={close}
        />
      )}
      {blocker.state === 'blocked' && (
        <Confirm
          title="unsaved"
          action="leave"
          cancel="stay"
          onCancel={blocker.reset}
          onConfirm={blocker.proceed}
        />
      )}
    </form>
  );
}

export function PublicLegalPage() {
  const { kind } = useParams();
  const { t } = useLocale();
  const q = useQuery({
    queryKey: ['public-legal', kind],
    enabled: !!publicClient && (kind === 'privacy' || kind === 'terms'),
    retry: false,
    queryFn: ({ signal }) =>
      rpc<PublishedLegal | null>(publicClient!, 'current_app_legal', { p_kind: kind }, signal),
  });
  return (
    <main className="main stack">
      <div className="topbar">
        <Brand />
        <LanguageSelect />
      </div>
      {!publicClient || !['privacy', 'terms'].includes(kind ?? '') ? (
        <Notice message="notFound" />
      ) : q.isPending ? (
        <Notice message="loading" positive />
      ) : q.isError ? (
        <>
          <Notice message="operationsError" />
          <button className="button fit" onClick={() => void q.refetch()}>
            {t('retry')}
          </button>
        </>
      ) : q.data ? (
        <ContentPreview row={q.data} />
      ) : (
        <Empty message="legalUnset" />
      )}
    </main>
  );
}
