import { expect, test } from '@playwright/test';

test('the public homepage links to the configured APK and protected admin panel', async ({ page }) => {
  await page.route('**/rest/v1/app_release_settings?*', (route) =>
    route.fulfill({ json: [{ latest_version: '1.2.3', apk_url: 'https://example.test/smartcouple.apk' }] }),
  );
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Make everyday life easier together.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Download Android APK' })).toHaveAttribute(
    'href',
    'https://example.test/smartcouple.apk',
  );
  await expect(page.getByText('Version 1.2.3')).toBeVisible();
  await page.getByRole('link', { name: 'Admin panel' }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test('the homepage handles an unpublished APK', async ({ page }) => {
  await page.route('**/rest/v1/app_release_settings?*', (route) => route.fulfill({ json: [] }));
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.getByRole('navigation').getByRole('link', { name: 'Features' }).click();
  await expect(page).toHaveURL(/#features$/);
  await expect(page.getByRole('heading', { name: 'Shared calendar' })).toBeVisible();
  await page.getByText('How do I install the APK?').click();
  await expect(page.getByText('Open the downloaded file on your Android phone.', { exact: false })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await expect(page.getByText('The Android download is currently unavailable.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Download Android APK' })).toHaveCount(0);
});
