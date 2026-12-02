import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_LOCAL_URL ?? 'http://127.0.0.1:54321';
assert(
  ['127.0.0.1', 'localhost', '[::1]'].includes(new URL(url).hostname),
  'Use a disposable loopback Supabase stack.',
);
const key = process.env.SUPABASE_LOCAL_PUBLIC_KEY;
assert(key, 'Set SUPABASE_LOCAL_PUBLIC_KEY.');
const client = () =>
  createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
const table = 'relationship_articles';
const list = 'id,title_fr,title_en,summary_fr,summary_en,category,cover_image_url,published_at';
const detail =
  'id,title_fr,title_en,summary_fr,summary_en,content_fr,content_en,category,cover_image_url,published_at';
const anonymous = client();

function checked(result) {
  assert.equal(result.error, null, result.error?.code ?? result.error?.status);
  return result.data;
}
async function signIn(identity) {
  const api = client();
  const email = process.env['SC_' + identity + '_EMAIL'];
  const password = process.env['SC_' + identity + '_PASSWORD'];
  assert(email && password, 'Set disposable credentials for ' + identity);
  const result = await api.auth.signInWithPassword({ email, password });
  return { api, result };
}
const { api: admin, result: adminLogin } = await signIn('ADMIN');
const { api: reader, result: readerLogin } = await signIn('READER');
const { api: unverified, result: unverifiedLogin } = await signIn('UNVERIFIED');
checked(adminLogin);
const readerUser = checked(readerLogin).user;
assert.equal(checked(await admin.rpc('is_article_admin')), true);
assert.equal(checked(await reader.rpc('is_article_admin')), false);
if (unverifiedLogin.error) assert.equal(unverifiedLogin.error.code, 'email_not_confirmed');
else {
  assert(!unverifiedLogin.data.user.email_confirmed_at);
  assert.equal(checked(await unverified.rpc('is_article_admin')), false);
}
assert((await anonymous.rpc('is_article_admin')).error);
assert((await anonymous.from(table).select('id').limit(1)).error);

const suffix = crypto.randomUUID();
const draft = {
  title_fr: 'Vérification ' + suffix,
  title_en: 'Verification ' + suffix,
  summary_fr: 'Résumé français',
  content_fr: '## Écouter',
  category: 'Communication',
  status: 'draft',
};
let id;
try {
  const inserted = checked(
    await admin.from(table).insert(draft).select('id,published_at,updated_at').single(),
  );
  id = inserted.id;
  assert.equal(inserted.published_at, null);
  const read = async () =>
    checked(
      await reader.from(table).select(detail).eq('status', 'published').eq('id', id).limit(1),
    );
  assert.deepEqual(await read(), []);
  assert.deepEqual(checked(await reader.from(table).select('id').eq('id', id)), []);
  assert.equal((await reader.from(table).insert(draft)).error?.code, '42501');
  assert.equal(
    (await reader.from('admin_users').insert({ user_id: readerUser.id })).error?.code,
    '42501',
  );

  const published = checked(
    await admin
      .from(table)
      .update({ status: 'published' })
      .eq('id', id)
      .eq('updated_at', inserted.updated_at)
      .select('published_at,updated_at')
      .single(),
  );
  assert(published.published_at);
  const [mobile] = await read();
  assert.equal(mobile.title_fr, draft.title_fr);
  assert.equal(mobile.content_fr, draft.content_fr);
  assert.equal(mobile.title_en, draft.title_en);
  assert.equal(mobile.summary_en ?? mobile.summary_fr, draft.summary_fr);
  const mobileList = checked(
    await reader
      .from(table)
      .select(list)
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .order('id')
      .range(0, 99),
  );
  assert(mobileList.some((row) => row.id === id));
  if (!unverifiedLogin.error)
    assert.deepEqual(checked(await unverified.from(table).select('id').eq('id', id)), []);
  assert.deepEqual(
    checked(await reader.from(table).update({ title_fr: 'Interdit' }).eq('id', id).select('id')),
    [],
  );
  assert.deepEqual(checked(await reader.from(table).delete().eq('id', id).select('id')), []);

  assert.equal(
    (
      await admin
        .from(table)
        .update({ title_fr: 'Périmé' })
        .eq('id', id)
        .eq('updated_at', inserted.updated_at)
        .select('id')
        .single()
    ).error?.code,
    'PGRST116',
  );
  const edited = checked(
    await admin
      .from(table)
      .update({ content_fr: '## Article modifié' })
      .eq('id', id)
      .eq('updated_at', published.updated_at)
      .select('updated_at,published_at')
      .single(),
  );
  assert.equal(edited.published_at, published.published_at);
  assert.equal((await read())[0].content_fr, '## Article modifié');
  const unpublished = checked(
    await admin
      .from(table)
      .update({ status: 'draft' })
      .eq('id', id)
      .eq('updated_at', edited.updated_at)
      .select('published_at')
      .single(),
  );
  assert.equal(unpublished.published_at, null);
  assert.deepEqual(await read(), []);
  console.log('Disposable Supabase article lifecycle and reader queries passed.');
} finally {
  if (id) checked(await admin.from(table).delete().eq('id', id).select('id').single());
}
