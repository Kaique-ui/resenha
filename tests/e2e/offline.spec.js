import { test, expect } from '@playwright/test';
import { seed, loaded } from './helpers.js';
test.use({ serviceWorkers: 'allow' });

test('PWA: depois da primeira visita, abre e joga sem internet', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'chromium-android', 'service worker testado no Chromium');
  await seed(page);
  await page.goto('/');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.waitForFunction(async () => (await caches.keys()).length > 0 && (await (await caches.open((await caches.keys())[0])).keys()).length > 30);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'A mesa é de vocês.' })).toBeVisible();
  await page.goto('/#/jogar/pato'); await loaded(page);
  await expect(page.locator('.notice')).toContainText('cartas');
  await page.locator('[data-act=start]').click();
  await expect(page.locator('.patocard h2')).toBeVisible();
  await context.setOffline(false);
});
