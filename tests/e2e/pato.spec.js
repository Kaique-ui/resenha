import { test, expect } from '@playwright/test';
import { seed, state, loaded } from './helpers.js';

test('Palpite de Pato: partida clássica de 10 rodadas até o Pato da Mesa, com recarga no meio', async ({ page }) => {
  await seed(page);
  await page.goto('/#/jogar/pato'); await loaded(page);
  await expect(page.getByRole('heading', { name: 'Palpite de Pato' })).toBeVisible();
  // turma de 4
  for (const n of ['Edu', 'Fabi', 'Gil']) await page.locator(`[data-pick="${n}"]`).click();
  await page.getByText('Ana', { exact: true }).last().click(); // começa com Ana
  await page.locator('[data-act=start]').click();
  for (let r = 1; r <= 10; r++) {
    await expect(page.locator('.pill').first()).toContainText(`Rodada ${r}/10`);
    await page.locator('[data-act=choose]').nth(r % 6).click();
    const s = await state(page, 'pato');
    const answer = s.cards[s.current].perguntas[s.selected].resposta;
    await page.locator('#bidv').fill(String(Math.max(0, answer - 1)));
    await page.getByRole('button', { name: 'Palpitar' }).click();
    // não pode repetir o mesmo número
    await page.locator('#bidv').fill(String(Math.max(0, answer - 1)));
    await page.getByRole('button', { name: 'Palpitar' }).click();
    await expect(page.locator('.toast.error').last()).toBeVisible();
    await page.locator('#bidv').fill(String(answer + 1 + r));
    await page.getByRole('button', { name: 'Palpitar' }).click();
    if (r === 3) { await page.reload(); await expect(page.locator('[data-act=nem]')).toBeEnabled(); }
    await page.locator('[data-act=nem]').click();
    await expect(page.locator('.result')).toContainText('leva');
    await expect(page.locator('.answer')).toHaveText(answer.toLocaleString('pt-BR'));
    await page.locator('[data-act=next]').click();
  }
  await expect(page.locator('h1')).toContainText(/Patos? da Mesa/);
  const s = await state(page, 'pato');
  expect(s.collections.flat().length).toBe(10);
  expect(new Set(s.collections.flat()).size).toBe(10);
  await page.locator('[data-act=rematch]').click();
  await expect(page.locator('.pill').first()).toContainText('Rodada 1/10');
});

test('Palpite de Pato: módulos Quer Apostar? e desfazer', async ({ page }) => {
  await seed(page);
  await page.goto('/#/jogar/pato'); await loaded(page);
  await page.locator('input[name=mod-aposta]').check({ force: true });
  await page.locator('[data-act=start]').click();
  await page.locator('[data-act=choose]').first().click();
  await page.locator('#bidv').fill('1'); await page.getByRole('button', { name: 'Palpitar' }).click();
  await page.locator('[data-act=nem]').click();
  await expect(page.getByText('Quer apostar?', { exact: true })).toBeVisible();
  await page.locator('[data-act=undo]').click();
  await expect(page.locator('[data-act=nem]')).toBeVisible();
  await page.locator('[data-act=nem]').click();
  await page.locator('[data-act=offer]').click();
  await page.locator('[data-act=withdraw]').click();
  await expect(page.locator('.turn')).toContainText('recuou');
});
