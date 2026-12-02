import { describe, expect, it } from 'vitest';
import {
  articleLanguage,
  articleSchemaFor,
  emptyForm,
  filterArticles,
  httpsUrl,
  localized,
  payload,
  selectedContent,
  type Summary,
} from './model';
import { validConfiguration, databaseError } from '@/lib/supabase';

const valid = {
  ...emptyForm,
  title_fr: 'À deux',
  summary_fr: 'Résumé',
  content_fr: '**Bonjour**',
  category: 'Communication',
};
const articleSchema = articleSchemaFor('fr');
describe('article contract', () => {
  it('supports English-only publication, requires both translations when selected, and preserves legacy data', () => {
    const english = { ...valid, title_en: 'Together', summary_en: 'Summary', content_en: 'Body' };
    const englishOnly = selectedContent(english, 'en');
    expect(articleSchemaFor('en').safeParse(englishOnly).success).toBe(true);
    expect(payload(englishOnly, 'draft').title_fr).toBeNull();
    expect(localized(englishOnly, 'title', 'fr')).toBe('Together');
    expect(articleSchemaFor('both').safeParse(english).success).toBe(true);
    expect(articleSchemaFor('both').safeParse(valid).success).toBe(false);
    const legacy = { ...valid, title_en: 'Together' };
    expect(articleLanguage(legacy)).toBe('legacy');
    expect(articleSchemaFor('legacy').safeParse(selectedContent(legacy, 'legacy')).success).toBe(
      true,
    );
  });
  it('requires French content and category even for drafts', () => {
    expect(articleSchema.safeParse(emptyForm).success).toBe(false);
    expect(articleSchema.safeParse({ ...valid, category: ' '.repeat(62) }).success).toBe(false);
    expect(articleSchema.safeParse({ ...valid, category: 'x'.repeat(61) }).success).toBe(false);
    expect(
      articleSchema.safeParse({ ...valid, category: 'Existing custom category' }).success,
    ).toBe(true);
  });
  it('serializes only editable columns and uses null for blank English fields', () => {
    expect(articleSchema.safeParse(valid).success).toBe(true);
    expect(payload({ ...valid, title_en: ' Together ', content_en: '  ' }, 'published')).toEqual({
      ...valid,
      title_en: 'Together',
      summary_en: null,
      content_en: null,
      cover_image_url: null,
      status: 'published',
    });
    expect(localized({ ...valid, title_en: 'Together' }, 'title', 'en')).toBe('Together');
    expect(localized(valid, 'summary', 'en')).toBe('Résumé');
  });
  it('accepts HTTPS image URLs and rejects unsafe or credential-bearing URLs', () => {
    expect(httpsUrl('https://example.test/cover.jpg')).toBeTruthy();
    for (const url of [
      'http://example.test/a',
      'javascript:alert(1)',
      'https://a:b@example.test/a',
      'https://example.test/a b',
    ]) {
      expect(articleSchema.safeParse({ ...valid, cover_image_url: url }).success).toBe(false);
    }
  });
  it('searches both languages and composes sorting and filters', () => {
    const base: Summary = {
      id: 'a',
      title_fr: 'À deux',
      title_en: 'Together',
      category: 'Communication',
      status: 'published',
      cover_image_url: null,
      published_at: '2026-12-01',
      updated_at: '2026-12-01',
    };
    const newer: Summary = {
      ...base,
      id: 'b',
      status: 'draft',
      published_at: null,
      updated_at: '2026-12-02',
    };
    expect(
      filterArticles([base, newer], 'TOGETHER', '', 'Communication', 'updated_at').map(
        (row) => row.id,
      ),
    ).toEqual(['b', 'a']);
    expect(
      filterArticles([base, newer], '', '', 'Communication', 'published_at').map((row) => row.id),
    ).toEqual(['a', 'b']);
    expect(
      filterArticles([base, newer], 'À deux', 'draft', 'Communication', 'published_at'),
    ).toEqual([newer]);
    expect(filterArticles([base], '', '', 'Organisation', 'published_at')).toEqual([]);
  });
  it('rejects privileged keys and translates common backend errors', () => {
    const jwt = (role: string) => 'header.' + btoa(JSON.stringify({ role })) + '.signature';
    expect(validConfiguration('https://example.test', jwt('service_role'), false)).toBe(false);
    expect(validConfiguration('https://example.test', jwt('anon'), false)).toBe(true);
    expect(validConfiguration('http://127.0.0.1:54321', 'sb_publishable_test', false)).toBe(false);
    expect(validConfiguration('http://127.0.0.1:54321', 'sb_publishable_test', true)).toBe(true);
    expect(databaseError({ code: 'PGRST202' })).toBe('migration');
    expect(databaseError({ code: '42501' })).toBe('permission');
    expect(databaseError({ code: 'PGRST116' })).toBe('conflict');
  });
});
