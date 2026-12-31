// Modo multi-celular SEM internet: um "código da mesa" de 5 caracteres carrega a semente da partida.
// Todo celular que digita o mesmo código (e o mesmo nº de pessoas) calcula a mesma distribuição e
// mostra só o assento escolhido. Não há comunicação entre aparelhos: o estado público (placar, vidas)
// fica no celular da mesa ou na conversa. Protege de olhadas honestas, não de quem trapaceia de propósito.
import { RegraError } from './rng.js';

const ALFA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem 0/O, 1/I
export const CODE_LEN = 5;

/** semente (0..2^25−1) → código. */
export function toCode(seed) {
  let n = (seed >>> 0) % 2 ** 25, out = '';
  for (let k = 0; k < CODE_LEN; k++) { out = ALFA[n % 32] + out; n = Math.floor(n / 32); }
  return out;
}
/** código → semente. Aceita minúsculas, espaços e hífen; rejeita caracteres fora do alfabeto. */
export function fromCode(code) {
  const c = String(code).toUpperCase().replace(/\s|-/g, '');
  if (c.length !== CODE_LEN) throw new RegraError(`O código tem ${CODE_LEN} caracteres.`);
  let n = 0;
  for (const ch of c) {
    const v = ALFA.indexOf(ch);
    if (v < 0) throw new RegraError(`Caractere inválido no código: ${ch}`);
    n = n * 32 + v;
  }
  return n;
}
/** Semente derivada para uma subpartida (rodada, nível…), estável entre aparelhos. */
export const derive = (seed, ...parts) => parts.reduce((h, p) => (Math.imul(h ^ (p + 0x9e3779b9), 0x85ebca6b) >>> 0) ^ (h >>> 13), seed >>> 0) >>> 0;
export const seed25 = (seed) => (seed >>> 0) % 2 ** 25;
