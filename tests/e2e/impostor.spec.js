import { test, expect } from '@playwright/test';
import { seed, held, state, loaded } from './helpers.js';

test('O Impostor: cartas secretas, pistas, voto secreto, última chance e placar', async ({ page }) => {
  await seed(page);
  await page.goto('/#/jogar/impostor'); await loaded(page);
  await page.locator('input[name=rounds][value="1"]').check({ force: true });
  await page.locator('[data-act=start]').click();
  const s0 = await state(page, 'impostor');
  const imp = s0.deal.impostors[0];
  for (let i = 0; i < 7; i++) {
    await expect(page.locator('.who')).toHaveText(s0.players[i]);
    await expect(page.locator('.rolecard')).toHaveCount(0); // nada secreto antes de segurar
    await held(page, 'peek');
    if (i === imp) { await expect(page.locator('.rolecard h2')).toHaveText('O IMPOSTOR'); await expect(page.locator('.rolecard')).not.toContainText(s0.deal.word); }
    else await expect(page.locator('.secretword')).toHaveText(s0.deal.word);
    await held(page, 'hide');
  }
  // recarregar no meio não revela nada
  await page.reload();
  await expect(page.locator('.secretword')).toHaveCount(0);
  for (let k = 0; k < 14; k++) await page.locator('[data-act=clue]').click();
  await page.locator('[data-act=vote]').click();
  for (let v = 0; v < 7; v++) {
    await held(page, 'readyvote');
    const s = await state(page, 'impostor');
    const voter = s.voters[s.voteIdx];
    await expect(page.locator(`[data-act=pick][data-i="${voter}"]`)).toHaveCount(0); // sem autovoto
    const target = voter === imp ? (imp + 1) % 7 : imp;
    await page.locator(`[data-act=pick][data-i="${target}"]`).click();
    await held(page, 'confirmvote');
  }
  await expect(page.locator('.rolecard h2')).toContainText('era impostor');
  await held(page, 'showword');
  await expect(page.locator('.secretcard')).toContainText(s0.deal.word);
  await page.locator('[data-act=guessno]').click();
  await expect(page.locator('.rolecard h2')).toHaveText('Vitória da mesa');
  await page.locator('[data-act=next]').click();
  await expect(page.locator('.endhero h1')).toContainText('Empate');
  await page.locator('[data-act=rematch]').click();
  const s1 = await state(page, 'impostor');
  expect(s1.deal.word).not.toBe(s0.deal.word);
});

test('O Impostor: voto aberto com empate vai para nova votação', async ({ page }) => {
  await seed(page, ['Ana', 'Beto', 'Caio', 'Duda']);
  await page.goto('/#/jogar/impostor'); await loaded(page);
  await page.locator('input[name=vote][value=aberto]').check({ force: true });
  await page.locator('[data-act=start]').click();
  for (let i = 0; i < 4; i++) { await held(page, 'peek'); await held(page, 'hide'); }
  await page.locator('[data-act=debate]').click();
  await page.locator('[data-act=vote]').click();
  for (const i of [0, 0, 1, 1]) await page.locator(`[data-act=cnt][data-i="${i}"][data-d="1"]`).click();
  await held(page, 'apurar');
  await expect(page.locator('h2')).toContainText('só entre os empatados');
  await expect(page.locator('[data-act=cnt][data-d="1"]')).toHaveCount(2);
});
