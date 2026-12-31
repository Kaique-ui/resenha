import { test, expect } from '@playwright/test';
import { seed, held, state, loaded } from './helpers.js';

test('Seletor: filtra por pessoas e explica o que ficou de fora', async ({ page }) => {
  await seed(page);
  await page.goto('/#/escolher');
  for (let k = 0; k < 5; k++) await page.locator('[data-act=pp][data-d="-1"]').click();
  await expect(page.locator('.bignum')).toHaveText('2');
  await expect(page.locator('.pickcard').first()).toBeVisible();
  await expect(page.locator('.picks')).toContainText('Frota');
  await expect(page.locator('.picks')).not.toContainText('Cidade Dorme');
  await page.locator('details summary').click();
  await expect(page.locator('details')).toContainText('Cidade Dorme');
});

test('Senha Cruzada (equipes): chave só ao segurar, pista, palpites e armadilha', async ({ page }) => {
  await seed(page);
  await page.goto('/#/jogar/senha'); await loaded(page);
  await page.locator('[data-act=start]').click();
  await expect(page.locator('.scell[class*="k-"]')).toHaveCount(0);
  await held(page, 'peekkey');
  await expect(page.locator('.scell.k-armadilha')).toHaveCount(1);
  await held(page, 'hidekey');
  const s = await state(page, 'senha');
  expect(JSON.stringify(s)).not.toContain('armadilha'); // chave não fica no estado salvo
  await page.locator('input[name=w]').fill('Teste'); await page.locator('input[name=n]').fill('1');
  await page.locator('form[data-act=clue] button').click();
  await expect(page.locator('.cluebar')).toContainText('Teste');
  // descobre a armadilha pelo mesmo cálculo do motor e toca nela
  const trap = await page.evaluate(async () => { const S = await import('/src/games/senha/engine.js'); const st = JSON.parse(localStorage.getItem('resenha:v1')).matches.senha.state; return S.key(st).cells.indexOf('armadilha'); });
  await page.locator(`[data-act=sel][data-i="${trap}"]`).click();
  await page.locator('[data-act=confirm]').click();
  await expect(page.locator('.endhero h1')).toContainText('venceu');
});

test('Senha Cruzada: chave em outro celular pelo código é a mesma', async ({ page }) => {
  await seed(page);
  await page.goto('/#/jogar/senha'); await loaded(page);
  await page.locator('[data-act=start]').click();
  const s = await state(page, 'senha');
  const code = await page.evaluate(async (sd) => (await import('/src/core/mesa.js')).toCode(sd), s.seed);
  await page.evaluate(() => { const st = JSON.parse(localStorage.getItem('resenha:v1')); delete st.matches.senha; localStorage.setItem('resenha:v1', JSON.stringify(st)); });
  await page.reload(); await loaded(page);
  await page.locator('details summary').last().click();
  await page.locator('input[name=code]').fill(code);
  await page.locator('form[data-act=openkey] button').click();
  await expect(page.locator('.scell.k-armadilha')).toHaveCount(1);
  const words = await page.locator('.scell').allTextContents();
  expect(words).toEqual(s.grid);
});

test('Onde Estamos?: cartas secretas, acusação unânime e pontos', async ({ page }) => {
  await seed(page, ['Ana', 'Beto', 'Caio', 'Duda']);
  await page.goto('/#/jogar/onde'); await loaded(page);
  await page.locator('input[name=rounds][value="1"]').check({ force: true });
  await page.locator('[data-act=start]').click();
  const s0 = await state(page, 'onde');
  const spy = s0.deal.spies[0];
  for (let i = 0; i < 4; i++) {
    await expect(page.locator('.rolecard')).toHaveCount(0);
    await held(page, 'peek');
    if (i === spy) await expect(page.locator('.rolecard h2')).toHaveText('O ESPIÃO');
    else await expect(page.locator('.rolecard')).toContainText('Sua função');
    await held(page, 'hide');
  }
  await expect(page.locator('.timer')).toBeVisible();
  const acc = (spy + 1) % 4;
  await page.locator('details summary').first().click();
  await page.locator(`[data-act=accuse][data-i="${acc}"]`).click();
  await page.locator(`[data-act=accused][data-i="${spy}"]`).click();
  await held(page, 'unanimous');
  await expect(page.locator('.rolecard h2')).toHaveText('Vitória da mesa');
  await page.locator('[data-act=next]').click();
  await expect(page.locator('.endhero h1')).toContainText(['Ana', 'Beto', 'Caio', 'Duda'][acc]);
});

test('Uníssono: mesa, mão pelo código, jogar carta, erro e nível', async ({ page }) => {
  await seed(page);
  await page.goto('/#/jogar/unissono');
  await page.locator('input[name=n][value="2"]').check({ force: true });
  await page.locator('[data-act=table]').click();
  await expect(page.locator('.codebig')).toHaveText(/^[A-Z2-9]{5}$/);
  await page.locator('[data-act=tab][data-t=mao]').click();
  await page.locator('input[name=seat]').fill('2');
  await page.locator('form[data-act=joinhand] button').click();
  await held(page, 'showhand');
  await expect(page.locator('.ucard')).toHaveCount(1);
  await page.locator('.ucard').click();
  await expect(page.locator('.ucard')).toHaveCount(0);
  await page.locator('[data-act=tab][data-t=mesa]').click();
  await held(page, 'mistake');
  await expect(page.locator('.pill').filter({ hasText: '♥' })).toHaveAttribute('aria-label', '1 vidas');
  await held(page, 'done');
  await expect(page.locator('.bignum')).toContainText('2');
});

test('Cofre (duelo): código secreto, tentativa com retorno e troca de papéis', async ({ page }) => {
  await seed(page, ['Ana', 'Beto']);
  await page.goto('/#/jogar/cofre');
  await page.locator('[data-act=start]').click();
  await held(page, 'making');
  for (const v of [0, 1, 2, 3]) await page.locator(`[data-act=pick][data-v="${v}"]`).click();
  await held(page, 'setcode');
  for (const v of [3, 2, 1, 0]) await page.locator(`[data-act=pick][data-v="${v}"]`).click();
  await page.locator('[data-act=guess]').click();
  await expect(page.locator('.rows li .fb .p')).toHaveCount(4);
  for (const v of [0, 1, 2, 3]) await page.locator(`[data-act=pick][data-v="${v}"]`).click();
  await page.locator('[data-act=guess]').click();
  await expect(page.locator('.rolecard h2')).toContainText('abriu o cofre');
  await page.locator('[data-act=next]').click();
  await expect(page.locator('.who')).toHaveText('Beto');
});

test('Frota: posicionar escondido, tiro, troca de vez sem vazar o mar', async ({ page }) => {
  await seed(page, ['Ana', 'Beto']);
  await page.goto('/#/jogar/frota');
  await page.locator('input[name=size][value="8"]').check({ force: true });
  await page.locator('[data-act=start]').click();
  for (let p = 0; p < 2; p++) {
    await expect(page.locator('.cell.ship')).toHaveCount(0);
    await held(page, 'open');
    await page.locator('[data-act=auto]').click();
    await expect(page.locator('.cell.ship')).toHaveCount(11);
    await held(page, 'ready');
  }
  await expect(page.locator('.cell')).toHaveCount(0); // tela neutra
  await held(page, 'aim');
  await expect(page.locator('.sea').first().locator('.cell.ship')).toHaveCount(0); // mar inimigo sem navios visíveis
  await page.locator('[data-act=fire1]').first().click();
  await expect(page.locator('.panel h2')).toHaveText(/Água!|Acertou!|Afundou/);
  await page.locator('[data-act=endturn]').click();
  await expect(page.locator('.who')).toBeVisible();
});

test('Noite Única: duas voltas secretas, debate, votação e revelação', async ({ page }) => {
  await seed(page, ['Ana', 'Beto', 'Caio', 'Duda']);
  await page.goto('/#/jogar/noite');
  await page.locator('[data-act=start]').click();
  for (let i = 0; i < 4; i++) {
    await expect(page.locator('.rolecard')).toHaveCount(0);
    await held(page, 'open');
    await expect(page.locator('.rolecard h2')).toBeVisible();
    const chips = page.locator('[data-act=pick]');
    const s = await state(page, 'noite');
    const need = { nenhum: 0 }[ (await page.evaluate(async ([st, seat]) => (await import('/src/games/noite/engine.js')).actPrompt(st, seat).alvo, [s, i])) ] ?? null;
    if (need !== 0) { const c = await chips.count(); if (c) { await chips.nth(0).click(); const two = await page.evaluate(async ([st, seat]) => (await import('/src/games/noite/engine.js')).actPrompt(st, seat).count, [s, i]); if (two === 2) await chips.nth(1).click(); } }
    await held(page, 'doact');
  }
  for (let i = 0; i < 4; i++) { await held(page, 'open'); await expect(page.locator('.rolecard p')).not.toBeEmpty(); await held(page, 'doreceipt'); }
  await page.locator('[data-act=debate]').click();
  await expect(page.locator('.timer')).toHaveText(/^[23]:\d\d$/);
  await page.locator('[data-act=tovote]').click();
  for (let i = 0; i < 4; i++) await page.locator(`select[data-vote="${i}"]`).selectOption(String((i + 1) % 4));
  await held(page, 'vote');
  await expect(page.locator('.endhero h1')).toHaveText(/venceu|venceram|Ninguém venceu/);
  await expect(page.locator('.scores li')).toHaveCount(4);
});
