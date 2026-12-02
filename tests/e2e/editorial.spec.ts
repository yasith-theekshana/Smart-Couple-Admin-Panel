import { expect, test, type Page } from '@playwright/test';

const id = '21300000-0000-4000-8000-000000000001';
async function backend(page: Page, options: { allowed?: boolean; failSave?: boolean } = {}) {
  let row: Record<string, unknown> | undefined;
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
    if (url.pathname.endsWith('/logout')) return respond({});
    if (url.pathname.endsWith('/user')) return respond(user);
    if (url.pathname.endsWith('/is_article_admin')) return respond(options.allowed ?? true);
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
  await page.goto('/articles/new');
  await expect(page).toHaveURL(/\/login$/);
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
  await expect(page).toHaveURL(/\/login$/);
});
test('denies an authenticated ordinary mobile user', async ({ page }) => {
  await backend(page, { allowed: false });
  await page.goto('/login');
  await login(page);
  await expect(page.getByRole('alert')).toHaveText('Administrator access required.');
  await page.goto('/articles/new');
  await expect(page.getByRole('alert')).toHaveText('Administrator access required.');
  await expect(page.getByRole('heading', { name: 'Create article' })).toHaveCount(0);
});
test('collapses navigation on mobile and closes the workspace when access is revoked', async ({
  page,
}) => {
  const options = { allowed: true };
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install();
  await backend(page, options);
  await page.goto('/login');
  await login(page);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  const menu = page.getByRole('button', { name: 'Toggle navigation' });
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await menu.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('navigation', { name: 'Editorial' })).toBeVisible();
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  options.allowed = false;
  await page.clock.fastForward(31_000);
  await expect(page.getByRole('alert')).toHaveText('Administrator access required.');
  await expect(page.getByRole('heading', { name: 'Settings' })).toHaveCount(0);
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
  await page.goto('/login');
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
  await page.locator('#article-category').fill('Communication');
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
test('saves an English-only draft and shows it in the French preview', async ({ page }) => {
  await backend(page);
  await page.goto('/login');
  await login(page);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await page.getByRole('link', { name: 'Create article' }).first().click();
  await page.getByLabel('Article language').selectOption('en');
  await expect(page.locator('#article-title_fr')).toHaveCount(0);
  await page.locator('#article-title_en').fill('English-only article');
  await page.locator('#article-summary_en').fill('English summary');
  await page.locator('#article-content_en').fill('English body');
  await page.locator('#article-category').fill('Communication');
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByText('Article saved.')).toBeVisible();
  await page.getByRole('link', { name: 'Preview' }).click();
  await expect(page.getByRole('heading', { name: 'English-only article' })).toBeVisible();
});
test('requests a recovery link and exchanges a PKCE callback before password update', async ({
  page,
}) => {
  await backend(page);
  await page.goto('/forgot-password');
  await page.getByLabel('Email').fill('editor@example.test');
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page.getByRole('status')).toContainText('If an account matches');
  await page.goto('/reset-password?code=disposable-browser-code');
  await page.getByLabel('Password', { exact: true }).fill('new-password');
  await page.getByRole('button', { name: 'Set new password' }).click();
  await expect(page.getByRole('status')).toHaveText(
    'Password updated. Sign in with your new password.',
  );
});
