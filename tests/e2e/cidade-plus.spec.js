import { test, expect } from '@playwright/test';
import { seed, held, state, loaded } from './helpers.js';

test('Cidade Dorme+: composição, sorteio secreto, roteiro, morte, votação e fim', async ({ page }) => {
  await seed(page);
  await page.goto('/#/jogar/cidade-plus'); await loaded(page);
  await page.locator('[data-act=opencat]').click();
  await expect(page.locator('.pcard')).toHaveCount(56); // jogáveis = 60 − 4 descartados
  await page.locator('[data-act=closecat]').click();
  // composição inválida bloqueia o sorteio
  await page.locator('[data-act=comp][data-id=detetive][data-d="1"]').click();
  await expect(page.locator('[data-act=start]')).toBeDisabled();
  await page.locator('[data-act=comp][data-id=detetive][data-d="-1"]').click();
  await page.locator('[data-act=start]').click();
  const s0 = await state(page, 'cidade-plus');
  for (let i = 0; i < 7; i++) {
    await expect(page.locator('.pcard')).toHaveCount(0);
    await held(page, 'peek');
    await expect(page.locator('.pcard h3')).toHaveText(s0.catalog[s0.roles[i]].nome);
    await held(page, 'hide');
  }
  await expect(page.locator('h2')).toContainText('acordem');
  // percorre o roteiro; no ataque registra a morte de um cidadão
  const victim = s0.roles.findIndex((r) => r === 'cidadao');
  for (let k = 0; k < 10; k++) {
    if (await page.locator('[data-act=today]').count()) break;
    if (await page.locator('[data-act=killopen]').count() && (await state(page, 'cidade-plus')).alive[victim]) {
      await page.locator('[data-act=killopen]').click();
      await page.locator(`[data-act=killpick][data-i="${victim}"]`).click();
      await page.locator('dialog button[value="1"]').click();
    }
    await page.locator('[data-act=step][data-d="1"]').click();
  }
  await page.locator('[data-act=today]').click();
  await expect(page.locator('h2').first()).toContainText(s0.players[victim]);
  await expect(page.locator('main')).not.toContainText('Cidadão'); // anúncio sem papel
  const att = s0.roles.findIndex((r) => r === 'assassino');
  for (let v = 0; v < 5; v++) await page.locator(`[data-act=cnt][data-i="${att}"][data-d="1"]`).click();
  await held(page, 'apurar');
  await expect(page.locator('.notice').first()).toContainText('cidade vence');
  await page.locator('[data-act=endopen]').click();
  await page.locator('[data-act=win][data-w=cidade]').click();
  await expect(page.locator('.endhero h1')).toHaveText('A cidade venceu!');
});

test('Regressão: mudar ajustes não duplica ações nos jogos', async ({ page }) => {
  await seed(page);
  await page.goto('/#/ajustes');
  const sw = page.locator('[data-set]').first();
  for (let k = 0; k < 3; k++) await sw.click({ force: true });
  await page.evaluate(() => { location.hash = '#/jogar/cidade-plus'; }); // mesma sessão, sem recarregar
  const n = page.locator('.comp li:has([data-id=cidadao]) .n');
  const before = Number(await n.textContent());
  await page.locator('[data-act=comp][data-id=cidadao][data-d="1"]').click();
  await expect(n).toHaveText(String(before + 1));
});
