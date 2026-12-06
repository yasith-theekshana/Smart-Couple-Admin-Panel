import { ExpandedDashboard } from './operations/metrics';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CircleCheck, Clock, FileText, Plus } from 'lucide-react';
import { Badge, Empty, Notice } from '@/components/ui';
import { LanguageSelect, useLocale } from '@/locales';
import { useAuth } from './auth/session';
import { authError, recover } from './auth/pages';
import { useArticles } from './articles/queries';
import { version } from '../../package.json';

export function Dashboard() {
  const { t, lang, date, category } = useLocale();
  const query = useArticles();
  const rows = query.data ?? [];
  const published = rows.filter((row) => row.status === 'published').length;
  const recent = rows.filter(
    (row) => Date.now() - Date.parse(row.updated_at) <= 7 * 24 * 60 * 60 * 1000,
  ).length;
  const counts = new Map<string, number>();
  for (const row of rows) counts.set(row.category, (counts.get(row.category) ?? 0) + 1);
  const stats = [
    { label: 'total', value: rows.length, icon: BookOpen, route: '/articles' },
    {
      label: 'published',
      value: published,
      icon: CircleCheck,
      route: '/articles?status=published',
    },
    {
      label: 'drafts',
      value: rows.length - published,
      icon: FileText,
      route: '/articles?status=draft',
    },
    { label: 'updatedRecently', value: recent, icon: Clock, route: '/articles' },
  ];
  return (
    <div className="stack dashboard">
      <section className="dashboard-hero">
        <div>
          <h1>{t('dashboard')}</h1>
          <p>{t('dashboardIntro')}</p>
        </div>
        <Link className="button gold" to="/articles/new">
          <Plus size={18} />
          {t('create')}
        </Link>
      </section>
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
        <>
          <div className="stats">
            {stats.map(({ label, value, icon: Icon, route }) => (
              <Link className="panel stat" to={route} key={label}>
                <span className="stat-icon">
                  <Icon size={20} />
                </span>
                <strong>{value.toLocaleString(lang)}</strong>
                <span>{t(label)}</span>
              </Link>
            ))}
          </div>
          <div className="dashboard-grid">
            <section className="panel">
              <div className="panel-head">
                <h2>{t('recent')}</h2>
                <Link className="text-link" to="/articles">
                  {t('allArticles')}
                </Link>
              </div>
              {rows.length ? (
                <ul className="data-list">
                  {rows.slice(0, 6).map((row) => (
                    <li key={row.id}>
                      <div>
                        <Link to={`/articles/${row.id}/edit`}>
                          {(lang === 'en' ? row.title_en : row.title_fr) ||
                            row.title_fr ||
                            row.title_en}
                        </Link>
                        <span>
                          {category(row.category)} · {date(row.updated_at)}
                        </span>
                      </div>
                      <Badge status={row.status} />
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty />
              )}
            </section>
            <section className="panel">
              <div className="panel-head">
                <h2>{t('byCategory')}</h2>
              </div>
              {counts.size ? (
                <ul className="data-list">
                  {[...counts]
                    .sort(([a], [b]) => category(a).localeCompare(category(b), lang))
                    .map(([name, value]) => (
                      <li key={name}>
                        <Link to={`/articles?category=${encodeURIComponent(name)}`}>
                          {category(name)}
                        </Link>
                        <strong>{value.toLocaleString(lang)}</strong>
                      </li>
                    ))}
                </ul>
              ) : (
                <Empty />
              )}
            </section>
          </div>
        </>
      )}
      <ExpandedDashboard />
    </div>
  );
}

export function SettingsPage({ signOut }: { signOut: ReactNode }) {
  const { t } = useLocale();
  const { client, session } = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const email = session?.user.email;
  const name: unknown = session?.user.user_metadata.display_name;
  return (
    <div className="stack settings">
      <h1>{t('adminSettings')}</h1>
      <section className="panel section stack">
        <h2>{t('account')}</h2>
        <dl>
          <dt>{t('identity')}</dt>
          <dd>{typeof name === 'string' && name.trim() ? name : email}</dd>
          <dt>{t('email')}</dt>
          <dd>{email}</dd>
        </dl>
        <button
          className="button fit"
          disabled={busy || !email}
          onClick={async () => {
            if (!email) return;
            setBusy(true);
            setMessage('');
            try {
              const { error } = await recover(client, email);
              setMessage(error ? authError(error, 'recoveryError') : 'sent');
            } catch {
              setMessage('recoveryError');
            } finally {
              setBusy(false);
            }
          }}
        >
          {t(busy ? 'loading' : 'passwordReset')}
        </button>
        {message && <Notice message={message} positive={message === 'sent'} />}
        {signOut}
      </section>
      <section className="panel section stack">
        <h2>{t('preferences')}</h2>
        <div className="row spread">
          <span>{t('language')}</span>
          <LanguageSelect />
        </div>
        <div className="row spread">
          <span>{t('version')}</span>
          <strong>{version}</strong>
        </div>
      </section>
    </div>
  );
}
