// Service worker: cache versionado, offline após a primeira visita. Atualização não apaga partidas (ficam no localStorage).
const VERSION = 'resenha-v0.3.0';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'src/styles.css', 'src/ui/app.js', 'src/ui/match.js', 'src/ui/components.js',
  'src/core/rng.js', 'src/core/store.js', 'src/core/platform.js', 'src/core/dom.js', 'src/core/content.js',
  'src/games/pato/engine.js', 'src/games/pato/view.js', 'src/games/quem/engine.js', 'src/games/quem/view.js',
  'src/games/cidade/engine.js', 'src/games/cidade/view.js', 'src/games/impostor/engine.js', 'src/games/impostor/view.js', 'src/games/mimica/engine.js', 'src/games/mimica/view.js', 'src/games/cidade-plus/engine.js', 'src/games/cidade-plus/view.js', 'content/cidade-plus/papeis.json', 'src/ui/catalog.js', 'src/games/noite/engine.js', 'src/games/noite/view.js', 'src/core/mesa.js', 'src/games/senha/engine.js', 'src/games/senha/view.js', 'src/games/onde/engine.js', 'src/games/onde/view.js', 'src/games/unissono/engine.js', 'src/games/unissono/view.js', 'src/games/cofre/engine.js', 'src/games/cofre/view.js', 'src/games/frota/engine.js', 'src/games/frota/view.js', 'content/index.json',
  'assets/logo.svg', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/pato.svg', 'assets/quem.svg', 'assets/cidade.svg', 'assets/cidade-plus.svg', 'assets/cidade-dia.svg',
  'assets/impostor.svg', 'assets/mimica.svg', 'assets/palavra.svg', 'assets/bomba.svg', 'assets/quiz.svg', 'assets/faccao-cidade.svg', 'assets/faccao-hostil.svg', 'assets/faccao-independente.svg', 'assets/senha.svg', 'assets/onde.svg', 'assets/unissono.svg', 'assets/cofre.svg', 'assets/frota.svg', 'assets/noite.svg'];
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(CORE);
    const idx = await (await fetch('content/index.json')).json();
    await c.addAll(Object.entries(idx).flatMap(([g, fs]) => fs.map((f) => `content/${g}/${f}`)));
  })());
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k); await self.clients.claim(); })());
});
// Rede primeiro (conteúdo novo quando online), cache como reserva offline.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    try {
      const r = await fetch(e.request);
      if (r.ok) (await caches.open(VERSION)).put(e.request, r.clone());
      return r;
    } catch {
      return (await caches.match(e.request, { ignoreSearch: true })) ?? (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error());
    }
  })());
});
