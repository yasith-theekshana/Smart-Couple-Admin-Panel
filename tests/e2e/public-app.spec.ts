import { expect, test, type Page } from '@playwright/test';

const apkUrl = 'https://pub-3e20f5bc016549e7903a9ea4744a9ac6.r2.dev/SmartCouple_Mobile_App_1.0.0.apk';

async function expectCenteredVersion(page: Page) {
  const release = page.locator('.public-app-release');
  await expect(release.locator('span')).toHaveText('Version 1.0.0');
  await page.evaluate(() => document.fonts.ready);
  const centers = await release.locator('a, span').evaluateAll((items) =>
    items.map((item) => {
      const rect = item.getBoundingClientRect();
      return rect.left + rect.width / 2;
    }),
  );
  expect(Math.abs(centers[0] - centers[1])).toBeLessThan(1);
}

test('all download links target the supplied R2 URL and admin stays protected', async ({ page }) => {
  await page.goto('/');
  await expectCenteredVersion(page);
  await expect(page.locator('#download ol li')).toHaveCount(4);
  await expect(page.locator('a[download]')).toHaveCount(3);
  for (const link of await page.locator('a[download]').all()) {
    await expect(link).toHaveAttribute('href', apkUrl);
  }
  await page.getByRole('link', { name: 'Admin panel' }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test('mobile navigation and APK download', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expectCenteredVersion(page);
  await page.getByRole('link', { name: 'Installation instructions' }).click();
  await expect(page).toHaveURL(/#download$/);
  await expect(page.locator('#download ol')).toContainText('Allow from this source');
  await page.getByRole('combobox').selectOption('fr');
  await expectCenteredVersion(page);
  await expect(page.locator('#download ol')).toContainText('Appuyez sur Installer');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await page.getByRole('combobox').selectOption('en');
  await page.getByRole('navigation').getByRole('link', { name: 'Features' }).click();
  await expect(page).toHaveURL(/#features$/);
  await expect(page.getByRole('heading', { name: 'Shared calendar' })).toBeVisible();
  await page.getByText('How do I install the APK?').click();
  await expect(page.getByText('Open the downloaded file on your Android phone.', { exact: false })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await expect(page.getByRole('link', { name: 'Download Android APK' })).toHaveAttribute('href', apkUrl);
});
