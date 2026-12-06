import { useState, type FormEvent } from 'react';
import { useBeforeUnload, useBlocker } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Confirm, Notice } from '@/components/ui';
import { useAuth } from '@/features/auth/session';
import { useLocale } from '@/locales';
import { httpsUrl } from '@/features/articles/model';
import { operationError } from './data';
import { compareVersions, type Release } from './data';

type ReleaseForm = Omit<Release, 'updated_at'>;
const empty: ReleaseForm = {
  latest_version: '',
  latest_build: 0,
  minimum_version: '',
  minimum_build: 0,
  apk_url: '',
  released_on: '',
  notes_fr: '',
  notes_en: '',
  support_email: '',
  support_url: null,
  support_phone: null,
  update_required: false,
};
export function releaseError(value: ReleaseForm) {
  if (
    ![value.latest_version, value.minimum_version].every((v) =>
      /^\d{1,9}\.\d{1,9}\.\d{1,9}$/.test(v),
    ) ||
    compareVersions(value.minimum_version, value.latest_version) > 0 ||
    ![value.minimum_build, value.latest_build].every(
      (n) => Number.isInteger(n) && n > 0 && n <= 2_100_000_000,
    ) ||
    value.minimum_build > value.latest_build ||
    (value.update_required && value.minimum_build <= 1)
  )
    return 'invalidRelease';
  if (!httpsUrl(value.apk_url) || (value.support_url && !httpsUrl(value.support_url)))
    return 'httpsOnly';
  if (!value.released_on || !/^\S+@[^\s@]+\.\S+$/.test(value.support_email))
    return 'invalidRelease';
}
export function ApplicationSettingsPage() {
  const { client, session } = useAuth();
  const q = useQuery({
    queryKey: ['operations', session?.user.id, 'release'],
    retry: false,
    queryFn: async ({ signal }) => {
      const { data, error } = await client
        .from('app_release_settings')
        .select('*')
        .abortSignal(signal)
        .maybeSingle();
      if (error) throw new Error(operationError(error));
      return data as Release | null;
    },
  });
  if (q.isPending) return <Notice message="loading" positive />;
  if (q.isError) return <Notice message={q.error.message} />;
  return <ReleaseEditor release={q.data} />;
}
function initial(release: Release | null): ReleaseForm {
  if (!release) return empty;
  const copy = { ...release } as ReleaseForm &
    Partial<Pick<Release, 'updated_at'>> & { singleton?: boolean };
  delete copy.updated_at;
  delete copy.singleton;
  return copy;
}
function ReleaseEditor({ release }: { release: Release | null }) {
  const { t } = useLocale();
  const { client } = useAuth();
  const cache = useQueryClient();
  const [form, change] = useState(() => initial(release));
  const [last, setLast] = useState(() => initial(release));
  const [timestamp, setTimestamp] = useState(release?.updated_at);
  const [message, show] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(last);
  const blocker = useBlocker(dirty);
  useBeforeUnload((event) => {
    if (dirty) event.preventDefault();
  });
  function set<K extends keyof ReleaseForm>(key: K, value: ReleaseForm[K]) {
    change((f) => ({ ...f, [key]: value }));
  }
  async function save() {
    setBusy(true);
    show('');
    try {
      const query = timestamp
        ? client
            .from('app_release_settings')
            .update(form)
            .eq('singleton', true)
            .eq('updated_at', timestamp)
        : client.from('app_release_settings').insert(form);
      const { data, error } = await query.select('updated_at').single();
      if (error) throw new Error(operationError(error));
      setLast(form);
      setTimestamp(data.updated_at);
      await cache.invalidateQueries({ queryKey: ['operations'] });
      show('saved');
    } catch (error) {
      show(error instanceof Error ? error.message : 'saveError');
    } finally {
      setConfirm(false);
      setBusy(false);
    }
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    const issue = releaseError(form);
    if (issue) show(issue);
    else if (form.update_required && dirty) setConfirm(true);
    else void save();
  }
  return (
    <form className="stack panel section" onSubmit={submit}>
      <div className="row">
        <strong>SmartCouple</strong>
        <span>com.smartcouple.app</span>
        <span>Android APK</span>
      </div>
      {message && <Notice message={message} positive={message === 'saved'} />}
      <label>
        {t('latestVersion')}
        <input
          required
          value={form.latest_version}
          onChange={(e) => set('latest_version', e.target.value.trim())}
        />
      </label>
      <label>
        {t('latestBuild')}
        <input
          type="number"
          min={1}
          required
          value={form.latest_build || ''}
          onChange={(e) => set('latest_build', Number(e.target.value))}
        />
      </label>
      <label>
        {t('minimumVersion')}
        <input
          required
          value={form.minimum_version}
          onChange={(e) => set('minimum_version', e.target.value.trim())}
        />
      </label>
      <label>
        {t('minimumBuild')}
        <input
          type="number"
          min={1}
          required
          value={form.minimum_build || ''}
          onChange={(e) => set('minimum_build', Number(e.target.value))}
        />
      </label>
      <label>
        {t('apkUrl')}
        <input
          type="url"
          required
          maxLength={2048}
          value={form.apk_url}
          onChange={(e) => set('apk_url', e.target.value.trim())}
        />
      </label>
      <label>
        {t('releasedOn')}
        <input
          type="date"
          required
          value={form.released_on}
          onChange={(e) => set('released_on', e.target.value)}
        />
      </label>
      <label>
        {t('releaseNotes')} · {t('french')}
        <textarea
          rows={4}
          maxLength={10000}
          value={form.notes_fr}
          onChange={(e) => set('notes_fr', e.target.value)}
        />
      </label>
      <label>
        {t('releaseNotes')} · {t('english')}
        <textarea
          rows={4}
          maxLength={10000}
          value={form.notes_en}
          onChange={(e) => set('notes_en', e.target.value)}
        />
      </label>
      <label className="row">
        <input
          type="checkbox"
          checked={form.update_required}
          onChange={(e) => set('update_required', e.target.checked)}
        />
        {t('requireUpdate')}
      </label>
      <p className="muted">{t('updateHelp')}</p>
      <label>
        {t('supportEmail')}
        <input
          type="email"
          required
          maxLength={254}
          value={form.support_email}
          onChange={(e) => set('support_email', e.target.value.trim())}
        />
      </label>
      <label>
        {t('supportWebsite')}
        <input
          type="url"
          maxLength={2048}
          value={form.support_url ?? ''}
          onChange={(e) => set('support_url', e.target.value.trim() || null)}
        />
      </label>
      <label>
        {t('supportPhone')}
        <input
          type="tel"
          maxLength={40}
          value={form.support_phone ?? ''}
          onChange={(e) => set('support_phone', e.target.value || null)}
        />
      </label>
      <button className="button primary fit" disabled={busy}>
        {t(busy ? 'loading' : 'saveChanges')}
      </button>
      {confirm && (
        <Confirm
          title="confirmApk"
          action="saveChanges"
          busy={busy}
          onCancel={() => setConfirm(false)}
          onConfirm={() => void save()}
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
