import { useQuery } from '@tanstack/react-query';
import type { SupabaseClient } from '@supabase/supabase-js';
import { useAuth } from '@/features/auth/session';
import { databaseError } from '@/lib/supabase';

export type UserRow = {
  email: string | null;
  verified: boolean;
  registered_at: string;
  last_sign_in_at: string | null;
  status: 'banned' | 'not_banned';
  preferred_language: 'fr' | 'en' | null;
};
export type UserPage = { rows: UserRow[]; total: number };
export type WorkspacePage = {
  rows: string[];
  total: number;
  filtered: number;
  active: number | null;
};
export type WorkspaceNotificationPage = {
  total: number;
  rows: { id: string; event: 'owner_left' | 'partner_left' | 'deleted'; created_at: string }[];
};
export type DashboardData = {
  users: { total: number; verified: number; unverified: number; today: number; month: number };
  workspaces: { total: number; active: number | null };
  announcements: { total: number; published: number; draft: number; expired: number };
  release: { version: string; released_on: string } | null;
  registrations: { date: string; count: number }[];
};
export type Release = {
  latest_version: string;
  latest_build: number;
  minimum_version: string;
  minimum_build: number;
  apk_url: string;
  released_on: string;
  notes_fr: string;
  notes_en: string;
  update_required: boolean;
  support_email: string;
  support_url: string | null;
  support_phone: string | null;
  updated_at: string;
};
export type Announcement = {
  id: string;
  kind: 'general' | 'update' | 'important' | 'feature';
  status: 'draft' | 'published';
  title_fr: string;
  title_en: string | null;
  message_fr: string;
  message_en: string | null;
  starts_at: string;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
};
export type Legal = {
  id: string;
  kind: 'privacy' | 'terms';
  version: string;
  title_fr: string;
  title_en: string | null;
  content_fr: string;
  content_en: string | null;
  effective_on: string;
  status: 'draft' | 'published';
  updated_at: string;
};
export type PublishedLegal = Omit<Legal, 'id' | 'status' | 'updated_at'>;

export function operationError(error: Parameters<typeof databaseError>[0], fallback = 'operationsError') {
  const key = databaseError(error, fallback);
  return key === 'migration' ? 'operationsMigration' : key;
}

export async function rpc<T>(
  client: SupabaseClient,
  name: string,
  args: Record<string, unknown> = {},
  signal?: AbortSignal,
) {
  const call = client.rpc(name, args);
  const { data, error } = await (signal ? call.abortSignal(signal) : call);
  if (error) throw new Error(operationError(error));
  return data as T;
}
export function useOperation<T>(name: string, args: Record<string, unknown> = {}) {
  const { client, session } = useAuth();
  return useQuery({
    queryKey: ['operations', session?.user.id, name, args],
    enabled: !!session,
    retry: false,
    queryFn: ({ signal }) => rpc<T>(client, name, args, signal),
  });
}

export function languageValue(fr: string, en: string | null, lang: string) {
  return lang === 'en' && en?.trim() ? en : fr;
}
export function compareVersions(left: string, right: string) {
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}
export function localDateTime(value: string) {
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}
