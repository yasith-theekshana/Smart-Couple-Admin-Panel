import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';

type AuthState = {
  client: SupabaseClient;
  session: Session | null | undefined;
  recovery: boolean;
  setRecovery: (value: boolean) => void;
  signOut: () => Promise<void>;
};
const Auth = createContext<AuthState | null>(null);
const recoveryKey = 'smartcouple.recovery';
const protectedQueries = {
  predicate: (query: { queryKey: readonly unknown[] }) => query.queryKey[0] !== 'public-legal',
};

export function AuthProvider({
  client,
  children,
}: {
  client: SupabaseClient;
  children: ReactNode;
}) {
  const [session, setSession] = useState<Session | null>();
  const [recovery, setRecoveryState] = useState(
    () =>
      sessionStorage.getItem(recoveryKey) === '1' ||
      (['/admin/reset-password', '/reset-password'].includes(location.pathname) && new URLSearchParams(location.search).has('code')),
  );
  const cache = useQueryClient();

  const setRecovery = useCallback((value: boolean) => {
    if (value) sessionStorage.setItem(recoveryKey, '1');
    else sessionStorage.removeItem(recoveryKey);
    setRecoveryState(value);
  }, []);

  useEffect(() => {
    let owner: string | undefined;
    const { data } = client.auth.onAuthStateChange((event, next) => {
      if (next?.user.id !== owner || event === 'SIGNED_OUT') cache.removeQueries(protectedQueries);
      owner = next?.user.id;
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      if (event === 'SIGNED_OUT') setRecovery(false);
      setSession(next);
    });
    return () => data.subscription.unsubscribe();
  }, [client, cache, setRecovery]);

  async function signOut() {
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) throw new Error('signOutError');
    cache.removeQueries(protectedQueries);
    setRecovery(false);
  }

  return (
    <Auth.Provider value={{ client, session, recovery, setRecovery, signOut }}>
      {children}
    </Auth.Provider>
  );
}
export function useAuth() {
  const auth = useContext(Auth);
  if (!auth) throw new Error('Missing AuthProvider');
  return auth;
}
