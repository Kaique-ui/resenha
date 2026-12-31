// RNG determinístico (mulberry32) com estado serializável. Nenhum motor usa Math.random.
export class RegraError extends Error {
  constructor(msg) { super(msg); this.name = 'RegraError'; }
}

/** Cria uma semente nova (somente na UI, fora dos motores). */
export function freshSeed() {
  if (globalThis.crypto?.getRandomValues) return globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
  return (Date.now() ^ (performance.now() * 1000)) >>> 0;
}

/** Avança o estado {seed} e devolve um float [0,1). */
export function next(rng) {
  let t = (rng.seed = (rng.seed + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Inteiro uniforme em [0, n) sem viés de módulo (rejeição). */
export function int(rng, n) {
  if (!Number.isInteger(n) || n <= 0) throw new RangeError('n inválido');
  const limit = Math.floor(4294967296 / n) * n;
  let x;
  do { x = Math.floor(next(rng) * 4294967296); } while (x >= limit);
  return x % n;
}

export function shuffle(rng, arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = int(rng, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export const pick = (rng, arr) => arr[int(rng, arr.length)];
export const clone = (x) => structuredClone(x);
