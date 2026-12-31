import { test, expect } from '@playwright/test';
import { seed, held, state, loaded } from './helpers.js';

test('Quem Sou Eu? clássico: tela neutra não revela, "não" passa a vez, recarga segura, fim', async ({ page }) => {
  await seed(page, ['Ana', 'Beto', 'Caio']);
  await page.goto('/#/jogar/quem'); await loaded(page);
  await page.locator('[data-act=start]').click();
  await expect(page.locator('.who')).toHaveText('Ana');
  const s0 = await state(page, 'quem');
  const anaId = s0.catalog[s0.assigned[0]].nome;
  await expect(page.locator('main')).not.toContainText(anaId);
  await page.reload();
  await expect(page.locator('main')).not.toContainText(anaId); // recarregar não revela
  // toque longo real no botão de começar
  await page.locator('[data-act=begin]').waitFor();
  const box = await page.locator('[data-act=begin]').boundingBox();
  await page.mouse.move(box.x + 20, box.y + 10); await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up();
  await expect(page.locator('.nm')).toHaveText(anaId);
  await page.locator('[data-act=ans][data-k=sim]').click();
  await page.locator('[data-act=ans][data-k=nao]').click();
  await expect(page.locator('main')).toContainText('ouviu um “não”');
  await expect(page.locator('main')).not.toContainText(anaId);
  await page.locator('[data-act=ready]').click();
  await expect(page.locator('.who')).toHaveText('Beto');
  for (let k = 0; k < 3; k++) {
    await held(page, 'begin');
    await held(page, 'right');
    const s = await state(page, 'quem');
    if (s.phase === 'end') break;
    await page.locator('[data-act=ready]').click();
  }
  await expect(page.locator('h1')).toContainText('descobriu primeiro');
});

test('Quem Sou Eu? com tempo: prazo real expira mesmo com a aba parada', async ({ page }) => {
  await seed(page, ['Ana', 'Beto']);
  await page.goto('/#/jogar/quem'); await loaded(page);
  await page.locator('label.segopt', { hasText: 'Rodadas com tempo' }).click();
  await page.locator('label.segopt', { hasText: '30 s' }).click();
  await page.locator('label.segopt', { hasText: '1 volta' }).click();
  await page.locator('[data-act=start]').click();
  await held(page, 'begin');
  await held(page, 'right');
  // avança o relógio do prazo: simula 31 s editando o deadline salvo e recarregando
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('resenha:v1')); d.matches.quem.state.deadline = Date.now() - 1; localStorage.setItem('resenha:v1', JSON.stringify(d)); });
  await page.reload();
  await expect(page.locator('main')).toContainText('Fim do turno de Ana');
  await expect(page.locator('main')).toContainText('✓ acertou');
});
