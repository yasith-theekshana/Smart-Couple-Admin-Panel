import type { SupabaseClient } from '@supabase/supabase-js';
import { databaseError } from '@/lib/supabase';
import { payload, type Article, type Form, type Status, type Summary } from './model';

const listFields = 'id,title_fr,title_en,category,cover_image_url,status,updated_at,published_at';
const table = 'relationship_articles';

export async function requireAdmin(client: SupabaseClient, signal?: AbortSignal) {
  const rpc = client.rpc('is_article_admin');
  const { data, error } = await (signal ? rpc.abortSignal(signal) : rpc);
  if (error) throw new Error(databaseError(error, 'accessError'));
  if (data !== true) throw new Error('denied');
}

export async function getArticles(client: SupabaseClient, signal: AbortSignal) {
  await requireAdmin(client, signal);
  const all: Summary[] = [];
  const size = 200;
  for (let offset = 0; ; offset += size) {
    const { data, error } = await client
      .from(table)
      .select(listFields)
      .order('updated_at', { ascending: false })
      .order('id')
      .range(offset, offset + size - 1)
      .abortSignal(signal);
    if (error) throw new Error(databaseError(error));
    all.push(...(data as Summary[]));
    if (data.length < size) return all;
  }
}

export async function getArticle(client: SupabaseClient, id: string, signal: AbortSignal) {
  await requireAdmin(client, signal);
  const { data, error } = await client
    .from(table)
    .select(`${listFields},summary_fr,summary_en,content_fr,content_en`)
    .eq('id', id)
    .abortSignal(signal)
    .single();
  if (error) throw new Error(databaseError(error));
  return data as Article;
}

export async function writeArticle(
  client: SupabaseClient,
  change:
    | { form: Form; status: Status; existing?: Summary }
    | { status: Status; existing: Summary }
    | { remove: Summary },
) {
  await requireAdmin(client);
  const source = client.from(table);
  const existing = 'remove' in change ? change.remove : change.existing;
  const query =
    'remove' in change
      ? source.delete()
      : existing
        ? source.update(
            'form' in change ? payload(change.form, change.status) : { status: change.status },
          )
        : source.insert(payload((change as { form: Form }).form, change.status));
  const operation = existing
    ? query.eq('id', existing.id).eq('updated_at', existing.updated_at)
    : query;
  const { data, error } = await operation.select('id').single();
  if (error)
    throw new Error(
      databaseError(
        error,
        'remove' in change ? 'deleteError' : 'form' in change ? 'saveError' : 'publishError',
      ),
    );
  return data.id as string;
}
