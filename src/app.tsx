import { lazy, Suspense, useState } from 'react';
import {
  createBrowserRouter,
  Link,
  Navigate,
  NavLink,
  Outlet,
  RouterProvider,
  useLocation,
} from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  ChevronDown,
  UsersRound,
  House,
  Megaphone,
  Smartphone,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  UserRound,
} from 'lucide-react';
import { LanguageSelect, useLocale } from '@/locales';
import { AuthProvider, useAuth } from '@/features/auth/session';
import { PublicAppPage } from '@/features/public-app';
import { AuthPage } from '@/features/auth/pages';
import { requireAdmin } from '@/features/articles/api';
import { ArticlesPage } from '@/features/articles/list';
import { Dashboard, SettingsPage } from '@/features/workspace';
import { OperationsGate, UsersPage, WorkspacesPage } from '@/features/operations/metrics';
import { Brand, Notice } from '@/components/ui';
import { client } from '@/lib/supabase';

const EditorPage = lazy(() =>
  import('@/features/articles/editor').then(({ EditorPage }) => ({ default: EditorPage })),
);
const ContentPage = lazy(() =>
  import('@/features/operations/content').then(({ ContentPage }) => ({ default: ContentPage })),
);
const PublicLegalPage = lazy(() =>
  import('@/features/operations/content').then(({ PublicLegalPage }) => ({ default: PublicLegalPage })),
);
const ApplicationSettingsPage = lazy(() =>
  import('@/features/operations/settings').then(({ ApplicationSettingsPage }) => ({ default: ApplicationSettingsPage })),
);

function SignOut() {
  const { signOut } = useAuth();
  const { t } = useLocale();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <>
      <button
        className="button signout"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setMessage('');
          try {
            await signOut();
          } catch {
            setMessage('signOutError');
          } finally {
            setBusy(false);
          }
        }}
      >
        <LogOut size={18} />
        {t(busy ? 'loading' : 'signOut')}
      </button>
      {message && <Notice message={message} />}
    </>
  );
}

function Gate() {
  const { client, session, recovery } = useAuth();
  const { t } = useLocale();
  const route = useLocation();
  const access = useQuery({
    queryKey: ['access', session?.user.id],
    enabled: !!session && !recovery && !!session.user.email_confirmed_at,
    queryFn: ({ signal }) => requireAdmin(client, signal).then(() => true),
    staleTime: 0,
    refetchInterval: 30_000,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });
  if (session === undefined)
    return (
      <div className="center-state">
        <Notice message="checking" positive />
      </div>
    );
  if (!session) return <Navigate to="/admin/login" replace />;
  if (recovery) return <Navigate to="/admin/reset-password" replace />;
  const error = session.user.email_confirmed_at ? access.error?.message : 'unverified';
  if (error)
    return (
      <div className="center-state">
        <section className="panel section stack">
          <Brand />
          <Notice message={error} />
          {error !== 'unverified' && (
            <button className="button fit" onClick={() => void access.refetch()}>
              {t('retry')}
            </button>
          )}
          <SignOut />
        </section>
      </div>
    );
  if (!access.data)
    return (
      <div className="center-state">
        <Notice message="checking" positive />
      </div>
    );
  return <Layout path={route.pathname} />;
}

const links = [
  { to: '/admin/dashboard', label: 'dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'userManagement', icon: UsersRound },
  { to: '/admin/workspaces', label: 'workspaceManagement', icon: House },
  { to: '/admin/articles', label: 'articles', icon: BookOpen },
  { to: '/admin/announcements', label: 'announcements', icon: Megaphone },
  { to: '/admin/application-settings', label: 'applicationSettings', icon: Smartphone },
  { to: '/admin/privacy-legal', label: 'privacyLegal', icon: FileText },
  { to: '/admin/settings', label: 'adminSettings', icon: Settings },
];

function Layout({ path }: { path: string }) {
  const { session } = useAuth();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const title =
    links.find((item) => item.to === path)?.label ??
    (path === '/admin/articles/new'
      ? 'create'
      : path.endsWith('/preview')
        ? 'reader'
        : path.endsWith('/edit')
          ? 'editArticle'
          : 'notFound');
  return (
    <div className="layout">
      <a href="#main" className="skip">
        {t('skip')}
      </a>
      <aside id="sidebar" className={open ? 'sidebar expanded' : 'sidebar'}>
        <Link to="/admin/dashboard" onClick={() => setOpen(false)} aria-label="SmartCouple">
          <Brand />
        </Link>
        <nav aria-label={t('editorial')}>
          {links.map(({ to, icon: Icon, label }) => (
            <NavLink
              end={to !== '/admin/articles' || path === '/admin/articles/new'}
              key={to}
              to={to}
              onClick={() => setOpen(false)}
            >
              <Icon size={19} />
              {t(label)}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-tail">
          <SignOut />
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="row">
            <button
              className="icon-button menu-toggle"
              aria-label={t('menu')}
              aria-expanded={open}
              aria-controls="sidebar"
              onClick={() => setOpen(!open)}
            >
              <Menu />
            </button>
            <strong>{t(title)}</strong>
          </div>
          <div className="row profile-area">
            <LanguageSelect />
            <details className="profile">
              <summary aria-label={t('profile')}>
                <span className="avatar">
                  <UserRound size={17} />
                </span>
                <span className="profile-email">{session?.user.email}</span>
                <ChevronDown size={15} />
              </summary>
              <div className="panel profile-menu">
                <span>{session?.user.email}</span>
                <Link to="/admin/settings">{t('adminSettings')}</Link>
                <SignOut />
              </div>
            </details>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="main">
          {title !== 'dashboard' && title !== 'articles' && title !== 'adminSettings' && (
            <h1 className="route-heading">{t(title)}</h1>
          )}
          <Suspense fallback={<Notice message="loading" positive />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}

const router = createBrowserRouter([
  { path: '/', element: <PublicAppPage /> },
  { path: '/admin/login', element: <AuthPage key="login" mode="login" /> },
  { path: '/admin/forgot-password', element: <AuthPage key="forgot" mode="forgot" /> },
  { path: '/admin/reset-password', element: <AuthPage key="reset" mode="reset" /> },
  {
    path: '/legal/:kind',
    element: <Suspense fallback={<Notice message="loading" positive />}><PublicLegalPage /></Suspense>,
  },
  {
    path: '/admin',
    element: <Gate />,
    children: [
      { index: true, element: <Navigate to="/admin/dashboard" replace /> },
      { path: '/admin/dashboard', element: <Dashboard /> },
      { path: '/admin/articles', element: <ArticlesPage /> },
      { path: '/admin/articles/new', element: <EditorPage /> },
      { path: '/admin/articles/:id/edit', element: <EditorPage editing /> },
      { path: '/admin/articles/:id/preview', element: <EditorPage preview /> },
      { path: '/admin/settings', element: <SettingsPage signOut={<SignOut />} /> },
      {
        element: <OperationsGate />,
        children: [
          { path: '/admin/users', element: <UsersPage /> },
          { path: '/admin/workspaces', element: <WorkspacesPage /> },
          { path: '/admin/announcements', element: <ContentPage key="announcements" /> },
          { path: '/admin/application-settings', element: <ApplicationSettingsPage /> },
          { path: '/admin/privacy-legal', element: <ContentPage key="legal" legal /> },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
  ...[
    '/login', '/forgot-password', '/reset-password', '/dashboard', '/articles',
    '/articles/new', '/articles/:id/edit', '/articles/:id/preview', '/settings',
    '/users', '/workspaces', '/announcements', '/application-settings', '/privacy-legal',
  ].map((path) => ({ path, element: <LegacyAdminRedirect /> })),
]);
function LegacyAdminRedirect() {
  const { pathname, search, hash, state } = useLocation();
  return <Navigate to={{ pathname: '/admin' + pathname, search, hash }} state={state} replace />;
}
function NotFound() {
  return (
    <Link className="button" to="/admin/dashboard">
      {useLocale().t('dashboard')}
    </Link>
  );
}
export function App() {
  const { t } = useLocale();
  return client ? (
    <AuthProvider client={client}>
      <RouterProvider router={router} />
    </AuthProvider>
  ) : window.location.pathname === '/' ? (
    <RouterProvider router={router} />
  ) : (
    <main className="center-state">
      <section className="panel section stack">
        <div className="row spread">
          <Brand />
          <LanguageSelect />
        </div>
        <h1>{t('config')}</h1>
        <Notice message="configHelp" />
      </section>
    </main>
  );
}
