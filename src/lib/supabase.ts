import { createClient } from '@supabase/supabase-js';

export function validConfiguration(url: string, key: string, development: boolean) {
  try {
    const parsed = new URL(url);
    const local = development && ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
    if (
      (!local && parsed.protocol !== 'https:') ||
      !['http:', 'https:'].includes(parsed.protocol) ||
      parsed.username ||
      parsed.password ||
      parsed.pathname !== '/' ||
      parsed.search ||
      parsed.hash
    )
      return false;
    if (/^sb_publishable_[\w-]+$/.test(key)) return true;
    const parts = key.split('.');
    if (parts.length !== 3) return false;
    return JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'anon';
  } catch {
    return false;
  }
}

const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';
export const client = validConfiguration(url, key, import.meta.env.DEV)
  ? createClient(url, key, { auth: { flowType: 'pkce', detectSessionInUrl: false } })
  : null;

export function databaseError(
  error: { code?: string; status?: number } | null,
  fallback = 'loadError',
) {
  const code = error?.code;
  if (import.meta.env.DEV && import.meta.env.MODE !== 'test') {
    console.debug('[SmartCouple editorial] Supabase request failed', {
      code: /^[A-Z0-9]{5,9}$/.test(code ?? '') ? code : undefined,
      status: Number.isInteger(error?.status) ? error?.status : undefined,
    });
  }
  if (['PGRST202', 'PGRST205', '42P01', '42883'].includes(code ?? '')) return 'migration';
  if (code === '42501') return 'permission';
  if (code === 'PGRST116') return 'conflict';
  if (code === '23514' || code === '23502') return 'invalidData';
  if (code === 'PGRST301' || error?.status === 401) return 'expired';
  if (error?.status === 0 || (!code && !error?.status)) return 'network';
  return fallback;
}
