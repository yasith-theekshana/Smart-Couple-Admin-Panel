import { z } from 'zod';

export const fields = [
  'title_fr',
  'summary_fr',
  'content_fr',
  'title_en',
  'summary_en',
  'content_en',
  'category',
  'cover_image_url',
] as const;
export type Field = (typeof fields)[number];
export type Form = Record<Field, string>;
export type Status = 'draft' | 'published';
export type Article = Record<'title_fr' | 'summary_fr' | 'content_fr' | 'category', string> &
  Record<'title_en' | 'summary_en' | 'content_en' | 'cover_image_url', string | null> & {
    id: string;
    status: Status;
    updated_at: string;
    published_at: string | null;
  };
export type Summary = Pick<
  Article,
  | 'id'
  | 'title_fr'
  | 'title_en'
  | 'category'
  | 'cover_image_url'
  | 'status'
  | 'updated_at'
  | 'published_at'
>;
export const emptyForm: Form = {
  title_fr: '',
  summary_fr: '',
  content_fr: '',
  title_en: '',
  summary_en: '',
  content_en: '',
  category: '',
  cover_image_url: '',
};
export const limits = {
  title_fr: 160,
  title_en: 160,
  summary_fr: 500,
  summary_en: 500,
  content_fr: 50000,
  content_en: 50000,
  category: 60,
  cover_image_url: 2048,
} satisfies Record<Field, number>;
export const knownCategories: Record<string, string> = {
  Communication: 'Communication',
  Finances: 'Finances',
  Organisation: 'Organisation',
  Responsabilités: 'Responsabilités',
};

export function httpsUrl(value: string) {
  try {
    const url = new URL(value);
    return /^https:\/\/[^\s\p{Cc}]+$/u.test(value) && !url.username && !url.password
      ? value
      : undefined;
  } catch {
    return undefined;
  }
}
const text = (max: number, required = false) =>
  z
    .string()
    .refine((value) => !required || !!value.trim(), 'required')
    .refine((value) => Array.from(value.trim()).length <= max, 'tooLong');
export const articleSchema = z.object({
  title_fr: text(limits.title_fr, true),
  title_en: text(limits.title_en),
  summary_fr: text(limits.summary_fr, true),
  summary_en: text(limits.summary_en),
  content_fr: text(limits.content_fr, true),
  content_en: text(limits.content_en),
  category: text(limits.category, true),
  cover_image_url: text(limits.cover_image_url).refine(
    (value) => !value.trim() || !!httpsUrl(value.trim()),
    'httpsOnly',
  ),
});
export function toForm(article: Article): Form {
  return Object.fromEntries(fields.map((key) => [key, article[key] ?? ''])) as Form;
}
export function payload(form: Form, status: Status) {
  return {
    title_fr: form.title_fr.trim(),
    summary_fr: form.summary_fr.trim(),
    content_fr: form.content_fr.trim(),
    title_en: form.title_en.trim() || null,
    summary_en: form.summary_en.trim() || null,
    content_en: form.content_en.trim() || null,
    category: form.category.trim(),
    cover_image_url: form.cover_image_url.trim() || null,
    status,
  };
}
export function localized(
  article:
    | Pick<
        Article,
        'title_fr' | 'title_en' | 'summary_fr' | 'summary_en' | 'content_fr' | 'content_en'
      >
    | Form,
  field: 'title' | 'summary' | 'content',
  lang: 'fr' | 'en',
) {
  return (
    (lang === 'en' && article[`${field}_en`]?.trim()
      ? article[`${field}_en`]
      : article[`${field}_fr`]) ?? ''
  );
}
export function filterArticles(
  rows: Summary[],
  search: string,
  status: string,
  category: string,
  sort: string,
) {
  const term = search.trim().toLocaleLowerCase();
  return rows
    .filter(
      (row) =>
        (!status || row.status === status) &&
        (!category || row.category === category) &&
        [row.title_fr, row.title_en].some((title) => title?.toLocaleLowerCase().includes(term)),
    )
    .sort((a, b) =>
      sort === 'published_at'
        ? (b.published_at ?? '').localeCompare(a.published_at ?? '') || a.id.localeCompare(b.id)
        : b.updated_at.localeCompare(a.updated_at) || a.id.localeCompare(b.id),
    );
}
