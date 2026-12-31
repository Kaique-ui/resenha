import { test, expect } from '@playwright/test';
import { seed, held, state, loaded } from './helpers.js';

test('Mimicando: equipes, turnos com tempo, passe, correção e vitória', async ({ page }) => {
  await seed(page);
  await page.goto('/#/jogar/mimica'); await loaded(page);
  await page.locator('input[name=rounds][value="2"]').check({ force: true });
  // troca manual de equipe
  const first = page.locator('[data-move]').first(); const name = await first.textContent();
  await first.click();
  await expect(page.locator('.teambox').nth(1)).toContainText(name);
  await page.locator('[data-act=start]').click();
  for (let turn = 0; turn < 4; turn++) {
    await expect(page.locator('.mimcard')).toHaveCount(0); // a equipe não vê a carta antes
    await held(page, 'go');
    await expect(page.locator('.mimword')).toBeVisible();
    if (turn === 0) { await page.locator('[data-act=pass]').click(); await expect(page.locator('[data-act=pass]')).toBeDisabled(); }
    await page.locator('[data-act=hit]').click();
    if (turn === 1) { await page.locator('[data-act=fix]').last().click(); await expect(page.locator('.scores').first()).toContainText('anulada'); }
    await page.locator('[data-act=next]').click();
  }
  const s = await state(page, 'mimica');
  expect(s.phase).toBe('end'); expect(s.played).toEqual([2, 2]);
  await expect(page.locator('.endhero h1')).toBeVisible();
});

test('Mimicando: tempo esgotado não pontua, inclusive após recarregar', async ({ page }) => {
  await seed(page, ['Ana', 'Beto', 'Caio', 'Duda']);
  await page.clock.install();
  await page.goto('/#/jogar/mimica'); await loaded(page);
  await page.locator('input[name=seconds][value="30"]').check({ force: true });
  await page.locator('[data-act=start]').click();
  await held(page, 'go');
  await page.clock.fastForward(31_000);
  await page.reload();
  await expect(page.locator('.handoff .eyebrow')).toHaveText('Fim do turno');
  const s = await state(page, 'mimica');
  expect(s.scores).toEqual([0, 0]); expect(s.log[0].cards[0].result).toBe('tempo');
});
