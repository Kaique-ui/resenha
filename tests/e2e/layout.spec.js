import { test, expect } from '@playwright/test';
import { seed, held } from './helpers.js';

const WIDTHS = [320, 360, 390, 430];
const SCREENS = [
  ['home', '/#/'], ['pato-preparo', '/#/jogar/pato'], ['quem-preparo', '/#/jogar/quem'], ['cidade-preparo', '/#/jogar/cidade'], ['turma', '/#/turma'], ['guia', '/#/guia'],
];

for (const w of WIDTHS) {
  test(`sem rolagem horizontal e capturas em ${w}px`, async ({ page }, info) => {
    await page.setViewportSize({ width: w, height: 800 });
    await seed(page);
    for (const [name, url] of SCREENS) {
      await page.goto(url);
      await page.waitForTimeout(250);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${name} @${w}`).toBe(true);
      if (info.project.name === 'chromium-android') await page.screenshot({ path: `reports/capturas/${w}-${name}.png`, fullPage: name === 'home' });
    }
  });
}

test('capturas de partida (390px)', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-android');
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page);
  await page.goto('/#/jogar/pato');
  await page.locator('[data-act=start]').click();
  await page.screenshot({ path: 'reports/capturas/390-pato-carta.png' });
  await page.locator('[data-act=choose]').nth(1).click();
  await page.locator('#bidv').fill('12'); await page.getByRole('button', { name: 'Palpitar' }).click();
  await page.screenshot({ path: 'reports/capturas/390-pato-palpite.png' });
  await page.locator('[data-act=nem]').click(); await page.waitForTimeout(300);
  await page.screenshot({ path: 'reports/capturas/390-pato-verso.png' });
  await page.goto('/#/jogar/quem'); await page.locator('[data-act=start]').click();
  await page.screenshot({ path: 'reports/capturas/390-quem-passagem.png' });
  await held(page, 'begin'); await page.screenshot({ path: 'reports/capturas/390-quem-testa.png' });
  await page.goto('/#/jogar/cidade'); await page.locator('[data-act=start]').click(); await held(page, 'peekrole');
  await page.screenshot({ path: 'reports/capturas/390-cidade-papel.png' });
  await held(page, 'hiderole'); for (let i = 0; i < 6; i++) { await held(page, 'peekrole'); await held(page, 'hiderole'); }
  await page.locator('[data-act=nightgo]').click();
  await page.screenshot({ path: 'reports/capturas/390-cidade-noite.png' });
});

test('acessibilidade básica: alvos de toque ≥ 44px nos controles principais', async ({ page }) => {
  await seed(page);
  await page.goto('/#/jogar/pato');
  const small = await page.evaluate(() => [...document.querySelectorAll('main button, main .btn, main .segopt span, .tabbar a')]
    .filter((e) => e.offsetParent !== null).map((e) => ({ t: e.textContent.trim().slice(0, 20), h: e.getBoundingClientRect().height })).filter((x) => x.h < 44));
  expect(small).toEqual([]);
});
