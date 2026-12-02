import { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { LanguageSelect, useLocale } from '@/locales';
import { useAuth } from './session';
import { Brand, Notice } from '@/components/ui';

export function authError(error: { code?: string; status?: number }, fallback: string) {
  if (error.code === 'email_not_confirmed') return 'unverified';
  if (error.code === 'invalid_credentials') return 'invalidCredentials';
  if (error.status === 0 || (error.code === 'unexpected_failure' && !error.status))
    return 'network';
  return fallback;
}

export function recover(client: ReturnType<typeof useAuth>['client'], email: string) {
  return client.auth.resetPasswordForEmail(email, {
    redirectTo: new URL('/reset-password', location.origin).href,
  });
}

export function AuthPage({ mode }: { mode: 'login' | 'forgot' | 'reset' }) {
  const { client, session, recovery, setRecovery, signOut } = useAuth();
  const { t } = useLocale();
  const locationState = useLocation();
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [code] = useState(() => new URLSearchParams(locationState.search).get('code'));
  const [exchanging, setExchanging] = useState(mode === 'reset' && !!code);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<{ email: string; password: string }>();

  useEffect(() => {
    if (mode !== 'reset' || !code) return;
    let current = true;
    void client.auth.exchangeCodeForSession(code).then(({ error }) => {
      if (!current) return;
      if (error) {
        setMessage('resetInvalid');
        setRecovery(false);
      } else setRecovery(true);
      setExchanging(false);
      void navigate('/reset-password', { replace: true });
    });
    return () => {
      current = false;
    };
  }, [client, code, mode, navigate, setRecovery]);

  if (mode === 'login' && session && !recovery) return <Navigate to="/dashboard" replace />;
  if (mode === 'login' && recovery && session) return <Navigate to="/reset-password" replace />;

  const blocked = mode === 'reset' && (!recovery || !session || exchanging);
  const submit = handleSubmit(async (values) => {
    setMessage('');
    const email = values.email?.trim();
    if (mode !== 'reset' && !z.email().safeParse(email).success) {
      setError('email', { message: 'invalidEmail' }, { shouldFocus: true });
      return;
    }
    if (mode !== 'forgot' && !values.password) {
      setError('password', { message: 'passwordRequired' }, { shouldFocus: true });
      return;
    }
    if (mode === 'reset' && values.password.length < 8) {
      setError('password', { message: 'passwordLength' }, { shouldFocus: true });
      return;
    }
    try {
      if (mode === 'login') {
        const { error } = await client.auth.signInWithPassword({
          email,
          password: values.password,
        });
        if (error) setMessage(authError(error, 'authError'));
      } else if (mode === 'forgot') {
        const { error } = await recover(client, email);
        if (error) setMessage(authError(error, 'recoveryError'));
        else setSent(true);
      } else if (!blocked) {
        const { error } = await client.auth.updateUser({ password: values.password });
        if (error) setMessage(authError(error, 'recoveryError'));
        else {
          await signOut();
          void navigate('/login', { replace: true, state: { reset: true } });
        }
      }
    } catch {
      setMessage(mode === 'login' ? 'authError' : 'recoveryError');
    }
  });

  return (
    <div className="auth-shell">
      <div className="auth-art">
        <Brand />
        <div className="art-rings" />
        <div className="auth-brand">
          <span>SmartCouple</span>
          <strong>{t('editorial')}</strong>
        </div>
      </div>
      <main className="auth-main">
        <div className="auth-language">
          <LanguageSelect />
        </div>
        <section className="auth-card">
          <h1>{t(mode === 'login' ? 'loginHeading' : mode === 'forgot' ? 'recovery' : 'reset')}</h1>
          {locationState.state?.reset && <Notice message="resetSuccess" positive />}
          {message && <Notice message={message} />}
          {sent && <Notice message="sent" positive />}
          {mode === 'reset' && !message && blocked && (
            <Notice
              message={exchanging || session === undefined ? 'loading' : 'resetInvalid'}
              positive={exchanging || session === undefined}
            />
          )}
          {!blocked && !sent && (
            <form className="stack" onSubmit={submit} noValidate>
              {mode !== 'reset' && (
                <label>
                  {t('email')}
                  <input
                    type="email"
                    autoComplete="email"
                    aria-invalid={!!errors.email}
                    {...register('email')}
                  />
                  {errors.email?.message && (
                    <span className="field-error" role="alert">
                      {t(errors.email.message)}
                    </span>
                  )}
                </label>
              )}
              {mode !== 'forgot' && (
                <label>
                  {t('password')}
                  <span className="password-control">
                    <input
                      type={visible ? 'text' : 'password'}
                      autoComplete={mode === 'reset' ? 'new-password' : 'current-password'}
                      aria-invalid={!!errors.password}
                      {...register('password')}
                    />
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={t(visible ? 'hide' : 'show')}
                      onClick={() => setVisible(!visible)}
                    >
                      {visible ? <EyeOff /> : <Eye />}
                    </button>
                  </span>
                  {errors.password?.message && (
                    <span className="field-error" role="alert">
                      {t(errors.password.message)}
                    </span>
                  )}
                </label>
              )}
              <button className="button primary" disabled={isSubmitting || session === undefined}>
                {t(
                  isSubmitting
                    ? 'loading'
                    : mode === 'login'
                      ? 'login'
                      : mode === 'forgot'
                        ? 'send'
                        : 'reset',
                )}
              </button>
            </form>
          )}
          <Link className="text-link" to={mode === 'login' ? '/forgot-password' : '/login'}>
            {t(mode === 'login' ? 'forgot' : 'backLogin')}
          </Link>
        </section>
      </main>
    </div>
  );
}
