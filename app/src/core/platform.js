// Recursos do aparelho: tela ligada, voz, vibração. Tudo opcional, com alternativa visual.
import { settings } from './store.js';

let lock = null, wantLock = false;
export const wakeLockSupported = () => 'wakeLock' in navigator;
export async function keepAwake(on = true) {
  wantLock = on;
  try {
    if (on && wakeLockSupported() && !lock && document.visibilityState === 'visible') {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => { lock = null; });
    } else if (!on && lock) { await lock.release(); lock = null; }
  } catch { lock = null; }
  return !!lock;
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && wantLock) keepAwake(true); });

export const voiceSupported = () => 'speechSynthesis' in window;
let ptVoice = null;
function pickVoice() {
  if (!voiceSupported()) return null;
  const vs = speechSynthesis.getVoices();
  ptVoice = vs.find((v) => v.lang === 'pt-BR') ?? vs.find((v) => v.lang?.startsWith('pt')) ?? null;
  return ptVoice;
}
if (voiceSupported()) speechSynthesis.addEventListener?.('voiceschanged', pickVoice);

/** Fala o texto (se a voz estiver ligada ou force). Resolve quando termina (ou após estimativa). */
export function speak(text, { force = false } = {}) {
  return new Promise((resolve) => {
    if (!voiceSupported() || (!settings().voice && !force)) return resolve(false);
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'pt-BR'; u.rate = 0.95; const v = ptVoice ?? pickVoice(); if (v) u.voice = v;
      const fallback = setTimeout(() => resolve(true), 1500 + text.length * 90);
      u.onend = u.onerror = () => { clearTimeout(fallback); resolve(true); };
      speechSynthesis.speak(u);
    } catch { resolve(false); }
  });
}
export function stopSpeaking() { try { speechSynthesis.cancel(); } catch {} }

export function buzz(pattern = 30) { if (settings().vibrate && navigator.vibrate) try { navigator.vibrate(pattern); } catch {} }
export const reducedMotion = () => !settings().motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
