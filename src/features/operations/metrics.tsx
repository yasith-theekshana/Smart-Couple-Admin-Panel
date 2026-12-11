import { useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { Notice, Empty } from '@/components/ui';
import { useLocale } from '@/locales';
import {
  useOperation,
  type DashboardData,
  type UserPage,
  type WorkspaceNotificationPage,
  type WorkspacePage,
} from './data';

export function OperationsGate() {
  const q = useOperation<boolean>('is_operations_admin');
  if (q.isPending) return <Notice message="checking" positive />;
  if (q.isError) return <Notice message={q.error.message} />;
  return q.data ? <Outlet /> : <Notice message="denied" />;
}
export function MetricCards({ items }: { items: [string, number | null][] }) {
  const { lang, t } = useLocale();
  return (
    <div className="stats">
      {items.map(([key, value]) => (
        <div className="panel stat" key={key}>
          <strong>{value === null ? '—' : value.toLocaleString(lang)}</strong>
          <span>{t(key)}</span>
        </div>
      ))}
    </div>
  );
}
export function ExpandedDashboard() {
  const { t, lang } = useLocale();
  const [period, setPeriod] = useState('7');
  const q = useOperation<DashboardData>('operations_dashboard', { p_period: period });
  if (q.isPending) return <Notice message="loading" positive />;
  if (!q.data) return <Notice message={q.error?.message ?? 'loadError'} />;
  const { users, workspaces, announcements, release, registrations } = q.data;
  return (
    <div className="stack">
      <section className="panel section stack">
        <h2>{t('users')}</h2>
        <MetricCards
          items={[
            ['registeredUsers', users.total],
            ['verifiedUsers', users.verified],
            ['unverifiedUsers', users.unverified],
            ['registrationsToday', users.today],
            ['registrationsMonth', users.month],
          ]}
        />
      </section>
      <section className="panel section stack">
        <h2>{t('workspaces')}</h2>
        <MetricCards
          items={[
            ['workspaceTotal', workspaces.total],
            ['workspaceActive', workspaces.active],
          ]}
        />
        {workspaces.active === null && <p>{t('workspaceUnavailable')}</p>}
      </section>
      <section className="panel section stack">
        <h2>{t('announcements')}</h2>
        <MetricCards
          items={[
            ['total', announcements.total],
            ['published', announcements.published],
            ['drafts', announcements.draft],
            ['expiredAnnouncement', announcements.expired],
          ]}
        />
      </section>
      <section className="panel section stack">
        <h2>{t('registrationChart')}</h2>
        <label>
          {t('period')}
          <select value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="7">{t('last7')}</option>
            <option value="30">{t('last30')}</option>
            <option value="year">{t('currentYear')}</option>
          </select>
        </label>
        <table>
          <thead>
            <tr>
              <th>{t('dateUtc')}</th>
              <th>{t('registeredUsers')}</th>
            </tr>
          </thead>
          <tbody>
            {registrations.map(({ date, count }) => (
              <tr key={date}>
                <td>
                  {new Intl.DateTimeFormat(lang, { timeZone: 'UTC', dateStyle: 'medium' }).format(
                    new Date(date),
                  )}
                </td>
                <td>
                  <meter
                    max={Math.max(1, ...registrations.map((p) => p.count))}
                    value={count}
                    aria-label={date}
                  />{' '}
                  {count}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="panel section stack">
        <h2>{t('applicationSettings')}</h2>
        <p>
          Android APK ·{' '}
          {release ? [release.version, release.released_on].join(' · ') : t('releaseUnset')}
        </p>
        <Link className="text-link" to="/admin/application-settings">
          {t('applicationSettings')}
        </Link>
      </section>
    </div>
  );
}
export const pageSize = 25;
export function Paging({
  page,
  total,
  setPage,
}: {
  page: number;
  total: number;
  setPage: (n: number) => void;
}) {
  const { t } = useLocale();
  return (
    <div className="pagination">
      <button className="button" disabled={!page} onClick={() => setPage(page - 1)}>
        {t('previous')}
      </button>
      <span>
        {page + 1} / {Math.max(1, Math.ceil(total / pageSize))}
      </span>
      <button
        className="button"
        disabled={(page + 1) * pageSize >= total}
        onClick={() => setPage(page + 1)}
      >
        {t('next')}
      </button>
    </div>
  );
}
export function UsersPage() {
  const { t, date } = useLocale();
  const [filters, setFilters] = useState({
    search: '',
    verified: '',
    status: '',
    language: '',
    sort: 'registered',
    desc: true,
    page: 0,
  });
  const set = <K extends keyof typeof filters>(k: K, v: (typeof filters)[K]) =>
    setFilters((f) => ({ ...f, page: 0, [k]: v }));
  const q = useOperation<UserPage>('operations_users', {
    p_search: filters.search.trim(),
    p_verified: filters.verified ? filters.verified === 'yes' : null,
    p_status: filters.status || null,
    p_language: filters.language || null,
    p_sort: filters.sort,
    p_desc: filters.desc,
    p_page: filters.page,
  });
  return (
    <section className="panel">
      <div className="filters">
        <label>
          {t('emailSearch')}
          <input
            maxLength={254}
            value={filters.search}
            onChange={(e) => set('search', e.target.value)}
          />
        </label>
        <label>
          {t('emailVerified')}
          <select value={filters.verified} onChange={(e) => set('verified', e.target.value)}>
            <option value="">{t('allStatuses')}</option>
            <option value="yes">{t('verifiedUsers')}</option>
            <option value="no">{t('unverifiedUsers')}</option>
          </select>
        </label>
        <label>
          {t('accountStatus')}
          <select value={filters.status} onChange={(e) => set('status', e.target.value)}>
            <option value="">{t('allStatuses')}</option>
            <option value="banned">{t('banned')}</option>
            <option value="not_banned">{t('not_banned')}</option>
          </select>
        </label>
        <label>
          {t('preferredLanguage')}
          <select value={filters.language} onChange={(e) => set('language', e.target.value)}>
            <option value="">{t('allLanguages')}</option>
            <option value="fr">{t('french')}</option>
            <option value="en">{t('english')}</option>
          </select>
        </label>
        <label>
          {t('sort')}
          <select value={filters.sort} onChange={(e) => set('sort', e.target.value)}>
            <option value="registered">{t('registeredAt')}</option>
            <option value="signin">{t('lastSignIn')}</option>
          </select>
        </label>
        <button className="button" onClick={() => set('desc', !filters.desc)}>
          {t(filters.desc ? 'newest' : 'oldest')}
        </button>
      </div>
      {q.isPending && <Notice message="loading" positive />}
      {q.isError && <Notice message={q.error.message} />}
      {q.data && (
        <>
          {!q.data.total ? (
            <Empty message="noMatches" />
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      'email',
                      'emailVerified',
                      'registeredAt',
                      'lastSignIn',
                      'accountStatus',
                      'preferredLanguage',
                    ].map((key) => (
                      <th key={key}>{t(key)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {q.data.rows.map((row, index) => (
                    <tr key={index}>
                      <td>{row.email ?? '—'}</td>
                      <td>{t(row.verified ? 'verifiedUsers' : 'unverifiedUsers')}</td>
                      <td>{date(row.registered_at)}</td>
                      <td>{date(row.last_sign_in_at)}</td>
                      <td>{t(row.status)}</td>
                      <td>
                        {row.preferred_language
                          ? t(row.preferred_language === 'fr' ? 'french' : 'english')
                          : '—'}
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
  );
}
function WorkspaceNotifications() {
  const { t, lang } = useLocale();
  const [page, setPage] = useState(0);
  const q = useOperation<WorkspaceNotificationPage>('operations_workspace_notifications', {
    p_page: page,
  });
  const dateTime = new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' });
  return (
    <section className="panel section stack" aria-labelledby="workspace-notifications-title">
      <div className="filters">
        <h2 id="workspace-notifications-title">{t('workspaceNotifications')}</h2>
        <button className="button" disabled={q.isFetching} onClick={() => void q.refetch()}>
          {t('workspaceNotificationRefresh')}
        </button>
      </div>
      {q.isPending && <Notice message="loading" positive />}
      {q.isError && <Notice message={q.error.message} />}
      {q.data &&
        (q.data.total === 0 ? (
          <Empty message="workspaceNotificationEmpty" />
        ) : (
          <>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th scope="col">{t('workspaceNotificationEvent')}</th>
                    <th scope="col">{t('workspaceNotificationTime')}</th>
                  </tr>
                </thead>
                <tbody>
                  {q.data.rows.map(({ id, event, created_at }) => (
                    <tr key={id}>
                      <td>{t(`workspaceEvent_${event}`)}</td>
                      <td>
                        <time dateTime={created_at}>{dateTime.format(new Date(created_at))}</time>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Paging page={page} total={q.data.total} setPage={setPage} />
          </>
        ))}
    </section>
  );
}

export function WorkspacesPage() {
  const { t, lang } = useLocale();
  const [filters, update] = useState({ from: '', to: '', desc: true, page: 0 });
  const set = <K extends keyof typeof filters>(k: K, v: (typeof filters)[K]) =>
    update((f) => ({ ...f, page: 0, [k]: v }));
  const invalid = !!filters.from && !!filters.to && filters.from > filters.to;
  const q = useOperation<WorkspacePage>('operations_workspaces', {
    p_from: filters.from || null,
    p_to: filters.to || null,
    p_desc: filters.desc,
    p_page: filters.page,
  });
  return (
    <div className="stack">
      <WorkspaceNotifications />
      {q.data && (
        <>
          <MetricCards
            items={[
              ['workspaceTotal', q.data.total],
              ['workspaceActive', q.data.active],
            ]}
          />
          {q.data.active === null && <p>{t('workspaceUnavailable')}</p>}
        </>
      )}
      <section className="panel">
        <div className="filters">
          <label>
            {t('fromUtc')}
            <input type="date" value={filters.from} onChange={(e) => set('from', e.target.value)} />
          </label>
          <label>
            {t('toUtc')}
            <input type="date" value={filters.to} onChange={(e) => set('to', e.target.value)} />
          </label>
          <button className="button" onClick={() => set('desc', !filters.desc)}>
            {t(filters.desc ? 'newest' : 'oldest')}
          </button>
        </div>
        {invalid ? (
          <Notice message="invalidDates" />
        ) : q.isPending ? (
          <Notice message="loading" positive />
        ) : q.isError ? (
          <Notice message={q.error.message} />
        ) : (
          <>
            <table>
              <thead>
                <tr>
                  <th>{t('workspaceCreated')}</th>
                </tr>
              </thead>
              <tbody>
                {q.data.rows.map((value, index) => (
                  <tr key={index}>
                    <td>
                      {new Intl.DateTimeFormat(lang, {
                        timeZone: 'UTC',
                        dateStyle: 'medium',
                      }).format(new Date(value))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!q.data.filtered && <Empty message="noMatches" />}
            <Paging page={filters.page} total={q.data.filtered} setPage={(p) => set('page', p)} />
          </>
        )}
      </section>
    </div>
  );
}
