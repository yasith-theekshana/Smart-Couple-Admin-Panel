import { expect, test, type Page } from '@playwright/test';

const id = '21300000-0000-4000-8000-000000000001';
async function backend(
  page: Page,
  options: { allowed?: boolean; failSave?: boolean; operations?: boolean } = {},
) {
  let row: Record<string, unknown> | undefined;
  const legalRows: Record<string, unknown>[] = [];
  let failed = false;
  let revision = 0;
  const user = {
    id,
    aud: 'authenticated',
    email: 'editor@example.test',
    email_confirmed_at: '2026-01-01T00:00:00Z',
    app_metadata: {},
    user_metadata: {},
    created_at: '2026-01-01T00:00:00Z',
  };
  const token = {
    access_token: 'mock-session',
    refresh_token: 'mock-refresh',
    expires_in: 3600,
    token_type: 'bearer',
    user,
  };
  await page.route('https://supabase.example.test/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    if (method === 'OPTIONS')
      return route.fulfill({
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': '*',
        },
      });
    const respond = (json: unknown, status = 200) =>
      route.fulfill({ status, json, headers: { 'Access-Control-Allow-Origin': '*' } });
    if (url.pathname.endsWith('/token')) {
      if (
        url.searchParams.get('grant_type') === 'password' &&
        request.postDataJSON().password === 'incorrect'
      ) {
        return respond(
          {
            code: 'invalid_credentials',
            error_code: 'invalid_credentials',
            msg: 'Invalid credentials',
          },
          400,
        );
      }
      return respond(token);
    }
    if (url.pathname.endsWith('/recover')) return respond({});
    if (url.pathname.endsWith('/verify')) {
      const { type, email, token: code } = request.postDataJSON();
      if (type === 'recovery' && email === user.email && code === '123456') return respond(token);
      return respond({ error_code: 'otp_expired', msg: 'Invalid or expired code' }, 403);
    }
    if (url.pathname.endsWith('/logout')) return respond({});
    if (url.pathname.endsWith('/user')) return respond(user);
    if (url.pathname.endsWith('/is_article_admin')) return respond(options.allowed ?? true);
    if (url.pathname.endsWith('/is_operations_admin')) return respond(options.operations ?? false);
    if (url.pathname.endsWith('/current_app_legal')) {
      const kind = request.postDataJSON().p_kind;
      return respond(
        legalRows
          .slice()
          .reverse()
          .find((entry) => entry.kind === kind && entry.status === 'published') ?? null,
      );
    }
    if (url.pathname.endsWith('/remove_legal_version')) {
      if (!options.operations) return respond({ code: '42501' }, 403);
      const { p_id, p_updated_at } = request.postDataJSON();
      const index = legalRows.findIndex((row) => row.id === p_id && row.updated_at === p_updated_at);
      if (index < 0) return respond(false);
      legalRows.splice(index, 1);
      return respond(true);
    }
    if (url.pathname.endsWith('/app_legal_versions')) {
      if (!options.operations) return respond({ code: '42501' }, 403);
      if (method === 'GET')
        return route.fulfill({
          json: legalRows,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Expose-Headers': 'Content-Range',
            'Content-Range': legalRows.length
              ? `0-${legalRows.length - 1}/${legalRows.length}`
              : '*/0',
          },
        });
      if (method === 'PATCH') {
        const existing = legalRows.find((entry) => url.searchParams.get('id') === `eq.${entry.id}`);
        if (!existing || existing.status === 'published') return respond({ code: '42501' }, 403);
        Object.assign(existing, request.postDataJSON(), { updated_at: new Date().toISOString() });
        return respond({ id: existing.id });
      }
      if (method === 'DELETE') {
        const index = legalRows.findIndex(
          (entry) =>
            entry.status === 'draft' &&
            url.searchParams.get('id') === `eq.${entry.id}` &&
            url.searchParams.get('updated_at') === `eq.${entry.updated_at}`,
        );
        if (index < 0) return respond({ code: 'PGRST116' }, 406);
        const [removed] = legalRows.splice(index, 1);
        return respond({ id: removed.id });
      }
      const draft = {
        ...request.postDataJSON(),
        id: crypto.randomUUID(),
        updated_at: new Date().toISOString(),
      };
      if (legalRows.some((row) => row.kind === draft.kind && row.version === draft.version)) {
        return route.fulfill({ status: 409, json: { code: '23505' }, headers: { 'Access-Control-Allow-Origin': '*' } });
      }
      legalRows.push(draft);
      return respond({ id: draft.id });
    }

    if (url.pathname.endsWith('/operations_dashboard'))
      return respond({
        users: { total: 1, verified: 1, unverified: 0, today: 0, month: 1 },
        workspaces: { total: 1, active: null },
        announcements: { total: 0, published: 0, draft: 0, expired: 0 },
        release: null,
        registrations: [],
      });
    if (url.pathname.endsWith('/operations_users')) {
      const search = request.postDataJSON().p_search;
      const rows =
        !search || 'reader@example.test'.includes(search)
          ? [
              {
                email: 'reader@example.test',
                verified: true,
                registered_at: '2026-12-01T08:00:00Z',
                last_sign_in_at: null,
                status: 'not_banned',
                preferred_language: 'en',
              },
            ]
          : [];
      return respond({ rows, total: rows.length });
    }
    if (url.pathname.endsWith('/operations_workspaces'))
      return respond({
        total: 1,
        active: null,
        filtered: 1,
        rows: ['2026-12-01T08:00:00Z'],
      });
    if (method === 'POST' && url.pathname.startsWith('/storage/v1/object/article-covers/'))
      return respond({ Key: url.pathname.split('/').slice(-2).join('/') });
    if (!url.pathname.endsWith('/relationship_articles')) return respond({}, 404);
    if (method === 'GET') return respond(url.searchParams.has('id') ? row : row ? [row] : []);
    if (method === 'DELETE') {
      row = undefined;
      return respond({ id });
    }
    if (options.failSave && !failed) {
      failed = true;
      return respond({ code: '23514', message: 'test database rejection' }, 400);
    }
    const next: Record<string, unknown> = {
      ...row,
      ...request.postDataJSON(),
      id,
      updated_at: new Date(Date.UTC(2026, 11, 2, 0, 0, revision++)).toISOString(),
    };
    next.published_at = next.status === 'published' ? (next.published_at ?? next.updated_at) : null;
    row = next;
    return respond({ id });
  });
}

async function login(page: Page, password = 'editor-password') {
  await page.getByLabel('Email').fill('editor@example.test');
  await page.locator('input[autocomplete="current-password"]').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}
test('guards direct URLs, localizes invalid login, restores an admin session and logs out', async ({
  page,
}) => {
  await backend(page);
  await page.goto('/admin/articles/new');
  await expect(page).toHaveURL(/\/admin\/login$/);
  await login(page, 'incorrect');
  await expect(page.getByRole('alert')).toHaveText('Email or password is incorrect.');
  await page.getByLabel('Interface language').selectOption('fr');
  await expect(page.getByRole('alert')).toHaveText('Adresse e-mail ou mot de passe incorrect.');
  await page.getByLabel('Langue de l’interface').selectOption('en');
  await login(page);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
});
test('denies an authenticated ordinary mobile user', async ({ page }) => {
  await backend(page, { allowed: false });
  await page.goto('/admin/login');
  await login(page);
  await expect(page.getByRole('alert')).toHaveText('Administrator access required.');
  await page.goto('/admin/articles/new');
  await expect(page.getByRole('alert')).toHaveText('Administrator access required.');
  await expect(page.getByRole('heading', { name: 'Create article' })).toHaveCount(0);
});
test('collapses navigation on mobile and closes the workspace when access is revoked', async ({
  page,
}) => {
  const options = { allowed: true };
  await page.setViewportSize({ width: 390, height: 360 });
  await page.clock.install();
  await backend(page, options);
  await page.goto('/admin/login');
  await login(page);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  const menu = page.getByRole('button', { name: 'Toggle navigation' });
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await menu.focus();
  await page.keyboard.press('Enter');
  const navigation = page.getByRole('navigation', { name: 'Editorial' });
  await expect(navigation).toBeVisible();
  await expect(navigation).toHaveCSS('scrollbar-width', 'none');
  expect(await navigation.evaluate((nav) => nav.scrollHeight > nav.clientHeight)).toBe(true);
  await navigation.hover();
  await page.mouse.wheel(0, 300);
  await expect.poll(() => navigation.evaluate((nav) => nav.scrollTop)).toBeGreaterThan(0);
  await page.getByRole('link', { name: 'Admin Settings', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Admin Settings' })).toBeVisible();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  options.allowed = false;
  await page.clock.fastForward(31_000);
  await expect(page.getByRole('alert')).toHaveText('Administrator access required.');
  await expect(page.getByRole('heading', { name: 'Admin Settings' })).toHaveCount(0);
});
test('shows server-scoped user and workspace metadata', async ({ page }) => {
  await backend(page, { operations: true });
  await page.goto('/admin/login');
  await login(page);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await page.getByRole('link', { name: 'User Management' }).click();
  await expect(page.getByText('reader@example.test')).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Username' })).toHaveCount(0);
  await page.getByLabel('Search by email').fill('absent');
  await expect(page.getByText('reader@example.test')).toHaveCount(0);
  await page.getByRole('link', { name: 'Workspace Management' }).click();
  await expect(
    page.getByText('Active means unarchived. The archival migration is required for this count.'),
  ).toBeVisible();
  await expect(page.getByRole('columnheader')).toHaveCount(1);
});
test('creates, previews, edits, publishes, filters, unpublishes and confirms deletion', async ({
  page,
}) => {
  await backend(page, { failSave: true });
  const uploaded: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().includes('/storage/v1/object/article-covers/'))
      uploaded.push(request.url());
  });
  await page.goto('/admin/login');
  await login(page);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await page.getByRole('link', { name: 'Create article' }).first().click();
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByText('This field is required.').first()).toBeVisible();
  await page.locator('#article-title_fr').fill('À deux');
  await page.locator('#article-summary_fr').fill('Résumé français');
  await page.locator('#article-content_fr').fill('## Écouter');
  await page.getByLabel('Article language').selectOption('both');
  await page.locator('#article-title_en').fill('Together');
  await page.locator('#article-summary_en').fill('English summary');
  await page.locator('#article-content_en').fill('English body');
  await page.locator('#article-category').selectOption('category:Communication');
  await page.getByLabel('Cover image', { exact: true }).setInputFiles({
    name: 'cover.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aJi8AAAAASUVORK5CYII=',
      'base64',
    ),
  });
  await expect(page.locator('.reader img[src^="blob:"]')).toBeVisible();
  await page.getByRole('link', { name: 'Dashboard', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Keep editing' }).click();
  const saved = page.waitForRequest(
    (request) =>
      request.method() === 'POST' && request.url().includes('/rest/v1/relationship_articles'),
  );
  await page.getByRole('button', { name: 'Save draft' }).click();
  // The first article write fails after Storage accepts the image.
  await expect(page.getByRole('alert')).toHaveText('The database rejected the article fields.');
  await expect(page.locator('#article-title_fr')).toHaveValue('À deux');
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByText('Article saved.')).toBeVisible();
  expect(uploaded).toHaveLength(1);
  const fileName = uploaded[0].split('/').at(-1);
  expect((await saved).postDataJSON().cover_image_url).toContain(
    '/storage/v1/object/public/article-covers/' + fileName,
  );
  await page.getByRole('link', { name: 'Preview' }).click();
  await page.getByLabel('Content language').selectOption('en');
  await expect(page.getByRole('heading', { name: 'Together' })).toBeVisible();
  await expect(page.getByText('English summary')).toBeVisible();
  await page.getByRole('link', { name: 'Articles', exact: true }).click();
  await page.getByRole('link', { name: 'Edit', exact: true }).click();
  await page.locator('#article-title_en').fill('Growing together');
  await page.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(page.getByText('Growing together')).toBeVisible();
  await page.getByLabel('Status', { exact: true }).selectOption('draft');
  await expect(page.getByText('No articles match these filters.')).toBeVisible();
  await page.getByLabel('Status', { exact: true }).selectOption('published');
  await page.getByLabel('Sort by').selectOption('published_at');
  await page.getByLabel('Search by title').fill('À deux');
  await expect(page.getByText('Growing together')).toBeVisible();
  await page.getByLabel('Status', { exact: true }).selectOption('');
  await page.getByRole('button', { name: 'Unpublish' }).click();
  await expect(page.getByRole('cell', { name: 'Draft', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByText('Growing together')).toBeVisible();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByText('Article deleted.')).toBeVisible();
  await expect(page.getByText('No articles yet.')).toBeVisible();
});
test('formats an English-only article and saves a reusable category', async ({ page }) => {
  await backend(page);
  await page.goto('/admin/login');
  await login(page);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await page.getByRole('link', { name: 'Create article' }).first().click();
  await page.getByLabel('Article language').selectOption('en');
  await expect(page.locator('#article-title_fr')).toHaveCount(0);
  await page.locator('#article-title_en').fill('English-only article');
  await page.locator('#article-summary_en').fill('English summary');
  await expect(page.getByRole('link', { name: 'Application Settings' })).toHaveCount(0);
  const body = page.locator('#article-content_en');
  await body.fill('English body');
  await body.evaluate((area: HTMLTextAreaElement) => area.setSelectionRange(7, 7));
  await page.getByRole('button', { name: 'Heading', exact: true }).click();
  await expect(
    page.locator('.reader').getByRole('heading', { name: 'English body' }),
  ).toBeVisible();
  await body.fill('First item\nSecond item');
  await body.press('Control+a');
  await page.getByRole('button', { name: 'List', exact: true }).click();
  await expect(page.locator('.reader').getByRole('listitem')).toHaveCount(2);
  await body.fill('Before fwdsfs after');
  await body.evaluate((area: HTMLTextAreaElement) => area.setSelectionRange(7, 13));
  await page.getByRole('button', { name: 'Quote', exact: true }).click();
  await expect(page.locator('.reader .markdown > p')).toHaveText('Before "fwdsfs" after');
  await page.getByRole('button', { name: 'Quote', exact: true }).click();
  await expect(body).toHaveValue('Before fwdsfs after');
  await body.fill('');
  await page.getByRole('button', { name: 'Quote', exact: true }).click();
  await page.keyboard.insertText('Typed quote');
  await expect(page.locator('.reader .markdown > p')).toHaveText('"Typed quote"');
  await body.fill('Strong and emphasized');
  await body.evaluate((area: HTMLTextAreaElement) => area.setSelectionRange(0, 7));
  await page.getByRole('button', { name: 'Bold', exact: true }).click();
  await expect(page.locator('.reader strong')).toHaveText('Strong');
  await body.evaluate((area: HTMLTextAreaElement) => area.setSelectionRange(15, 25));
  await page.getByRole('button', { name: 'Italic', exact: true }).click();
  await expect(page.locator('.reader em')).toHaveText('emphasized');
  await body.fill('Read more');
  await body.press('Control+a');
  await page.getByRole('button', { name: 'Link', exact: true }).click();
  await page.keyboard.insertText('https://example.test');
  await expect(page.locator('.reader').getByRole('link', { name: 'Read more' })).toHaveAttribute(
    'href',
    'https://example.test',
  );
  await body.fill(`${await body.inputValue()}\n\nfwdsfs`);
  await body.evaluate((area: HTMLTextAreaElement) => area.setSelectionRange(area.value.length - 6, area.value.length));
  await page.getByRole('button', { name: 'Quote', exact: true }).click();
  const categoryPicker = page.locator('#article-category');
  await categoryPicker.selectOption('category:Communication');
  await categoryPicker.selectOption('custom');
  await page.getByLabel('New category').fill('Shared goals');
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByText('Article saved.')).toBeVisible();
  await page.getByRole('link', { name: 'Preview' }).click();
  await expect(page.getByRole('heading', { name: 'English-only article' })).toBeVisible();
  await expect(page.getByText('"fwdsfs"', { exact: true })).toBeVisible();
  await expect(page.getByText('Shared goals', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Articles', exact: true }).click();
  await page.getByRole('link', { name: 'Edit', exact: true }).click();
  await expect(categoryPicker).toHaveValue('category:Shared goals');
});
test('requests a recovery link and exchanges a PKCE callback before password update', async ({
  page,
}) => {
  await backend(page);
  await page.goto('/admin/forgot-password');
  await page.getByLabel('Email').fill('editor@example.test');
  await page.getByRole('button', { name: 'Send reset code' }).click();
  await expect(page.getByRole('status')).toContainText('If an account matches');
  await page.goto('/admin/reset-password?code=disposable-browser-code');
  await page.getByLabel('Password', { exact: true }).fill('new-password');
  await page.getByRole('button', { name: 'Set new password' }).click();
  await expect(page.getByRole('status')).toHaveText('Password updated. Sign in with your new password.');
});

test('verifies an emailed reset code before accepting a new password', async ({ page }) => {
  await backend(page);
  await page.goto('/admin/forgot-password');
  await page.getByLabel('Email', { exact: true }).fill('editor@example.test');
  await page.getByRole('button', { name: 'Send reset code' }).click();
  await page.getByLabel('Email reset code').fill('111111');
  await page.getByRole('button', { name: 'Verify code' }).click();
  await expect(page.getByRole('alert')).toContainText('Enter a valid reset code');
  await expect(page.getByLabel('Password', { exact: true })).toHaveCount(0);
  await page.getByLabel('Email reset code').fill('123456');
  await page.getByRole('button', { name: 'Verify code' }).click();
  await expect(page).toHaveURL(/\/admin\/reset-password$/);
  await page.getByLabel('Password', { exact: true }).fill('new-password');
  await page.getByRole('button', { name: 'Set new password' }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole('status')).toHaveText(
    'Password updated. Sign in with your new password.',
  );
});

test('legal editor requires review, retains the published version and exposes only published content', async ({
  page,
}) => {
  await backend(page, { operations: true });
  await page.goto('/admin/login');
  await login(page);
  await page.getByRole('link', { name: 'Privacy & Legal' }).click();
  await page.getByRole('button', { name: 'Create document draft' }).click();
  await page.locator('input[maxlength="160"]').nth(0).fill('Confidentialité test');
  await page.locator('textarea').nth(0).fill('**Texte français**');
  await page.locator('input[maxlength="160"]').nth(1).fill('Privacy fixture');
  await page.locator('textarea').nth(1).fill('**English text**');
  await page.locator('input[maxlength="24"]').fill('1');
  await page.locator('input[type=date]').fill('2026-12-02');
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByRole('cell', { name: 'Privacy fixture' })).toBeVisible();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByRole('button', { name: 'Publish', exact: true }).click();
  const review = page.getByRole('dialog');
  await expect(review).toContainText('Has the owner reviewed this document for publication?');
  await review.getByRole('button', { name: 'Publish', exact: true }).click();
  await page.getByRole('button', { name: 'New revision' }).click();
  await expect(page.locator('input[maxlength="24"]')).toHaveValue('');
  await page.locator('input[maxlength="160"]').nth(1).fill('Unpublished revision');
  await page.locator('input[maxlength="24"]').fill('1');
  await page.locator('input[type=date]').fill('2026-12-03');
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByText(/This version is already in use/)).toBeVisible();
  await expect(page.locator('input[maxlength="160"]').nth(1)).toHaveValue('Unpublished revision');
  await page.locator('input[maxlength="24"]').fill('2');
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByRole('cell', { name: 'Unpublished revision' })).toBeVisible();
  const draft = page.getByRole('row', { name: /Unpublished revision/ });
  const published = page.getByRole('row', { name: /Privacy fixture/ });
  await expect(published.getByRole('button', { name: 'Delete', exact: true })).toBeVisible();
  await draft.getByRole('button', { name: 'Delete', exact: true }).click();
  const deletion = page.getByRole('dialog');
  await expect(deletion).toContainText('Delete this legal draft?');
  await deletion.getByRole('button', { name: 'Cancel' }).click();
  await expect(draft).toBeVisible();
  await draft.getByRole('button', { name: 'Delete', exact: true }).click();
  await deletion.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(draft).toHaveCount(0);
  await expect(published).toBeVisible();
  await page.goto('/legal/privacy');
  await expect(page.getByRole('heading', { name: 'Privacy fixture' })).toBeVisible();
  await expect(page.getByText('Unpublished revision')).toHaveCount(0);
  await page.goto('/admin/privacy-legal');
  await published.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(deletion).toContainText('Remove this published document?');
  await deletion.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(published).toHaveCount(0);
  await page.goto('/legal/privacy');
  await expect(page.getByText('No published document is currently available.')).toBeVisible();
});
