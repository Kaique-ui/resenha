import { test, expect } from '@playwright/test';
import { seed, held, state, loaded } from './helpers.js';

test('Cidade Dorme: distribuição secreta, noites, votação e vitória', async ({ page }) => {
  await seed(page);
  await page.goto('/#/jogar/cidade'); await loaded(page);
  await page.locator('[data-act=start]').click();
  for (let i = 0; i < 7; i++) {
    await expect(page.locator('.who')).toBeVisible();
    await expect(page.locator('.rolecard')).toHaveCount(0); // papel só aparece após segurar
    await held(page, 'peekrole');
    await expect(page.locator('.rolecard h2')).toBeVisible();
    await held(page, 'hiderole');
  }
  let guard = 0;
  while (guard++ < 40) {
    const s = await state(page, 'cidade');
    if (s.phase === 'end') break;
    if (s.phase === 'night') {
      if (await page.locator('[data-act=nightgo]').count()) { await page.locator('[data-act=nightgo]').click(); continue; }
      if (await page.locator('[data-act=secretok]').count()) { await held(page, 'secretok'); continue; }
      if (await page.locator('[data-act=dummy]').count()) { await page.locator('[data-act=dummy]').click(); continue; }
      await page.locator('[data-act=target]').first().click();
      await held(page, 'confirmtarget');
    } else if (s.phase === 'morning') await page.locator('[data-act=today]').click();
    else if (s.phase === 'day') {
      // todos votam em um assassino vivo
      const k = s.roles.findIndex((r, i) => r === 'assassino' && s.alive[i]);
      const alive = s.alive.filter(Boolean).length;
      for (let v = 0; v < alive - 1; v++) await page.locator(`[data-act=cnt][data-i="${k}"][data-d="1"]`).click();
      await held(page, 'apurar');
    } else if (s.phase === 'verdict') await page.locator('[data-act=tonight]').click();
  }
  await expect(page.locator('.rolecard h2')).toHaveText(/venceu/);
  await expect(page.locator('main')).toContainText('O que aconteceu à noite');
});
