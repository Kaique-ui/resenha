export const GROUP = ['Ana', 'Beto', 'Caio', 'Duda', 'Edu', 'Fabi', 'Gil'];
export async function seed(page, group = GROUP, extra = {}) {
  await page.addInitScript(([g, e]) => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('resenha:v1', JSON.stringify({ version: 1, group: g, settings: { voice: false, motion: false, vibrate: false }, matches: {}, used: {}, history: [], ...e }));
      sessionStorage.setItem('seeded', '1');
    }
  }, [group, extra]);
}
/** Botões "segure": dispara o evento que o app escuta após o toque longo. */
export async function held(page, act, nth = 0) {
  await page.locator(`[data-act="${act}"]`).nth(nth).dispatchEvent('held', { bubbles: true });
}
export async function noHorizontalScroll(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}
export const state = (page, game) => page.evaluate((g) => JSON.parse(localStorage.getItem('resenha:v1')).matches[g]?.state ?? null, game);
/** Espera o conteúdo do jogo carregar (a tela de preparo re-renderiza quando o pacote chega). */
export async function loaded(page) {
  await page.waitForFunction(() => !document.querySelector('#app')?.textContent.includes('Carregando'));
}
