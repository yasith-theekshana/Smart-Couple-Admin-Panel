import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { LocaleProvider } from '@/locales';
import { emptyForm } from './model';
import { ArticleMarkdown, Reader } from './preview';

afterEach(cleanup);
it('renders formatting and drops HTML, unsafe links and Markdown images', () => {
  const { container } = render(
    <ArticleMarkdown
      value={
        '## Heading\n\n**Bold** and *italic*\n\n[bad](javascript:alert%281%29) [safe](https://example.test/)\n\n![remote](https://example.test/pixel)\n\n<script>danger()</script>'
      }
    />,
  );
  expect(screen.getByRole('heading', { name: 'Heading' })).toBeTruthy();
  expect(container.querySelector('strong')?.textContent).toBe('Bold');
  expect(container.querySelector('em')?.textContent).toBe('italic');
  expect(screen.getByRole('link', { name: 'safe' }).getAttribute('href')).toBe(
    'https://example.test/',
  );
  expect(screen.queryByRole('link', { name: 'bad' })).toBeNull();
  expect(container.querySelector('script, img')).toBeNull();
});
it('starts in French and uses field-level fallback in English', () => {
  render(
    <LocaleProvider>
      <Reader
        article={{
          ...emptyForm,
          title_fr: 'Titre français',
          title_en: 'English title',
          summary_fr: 'Résumé français',
        }}
      />
    </LocaleProvider>,
  );
  expect(screen.getByRole('heading', { name: 'Titre français' })).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Content language'), { target: { value: 'en' } });
  expect(screen.getByRole('heading', { name: 'English title' })).toBeTruthy();
  expect(screen.getByText('Résumé français')).toBeTruthy();
});
