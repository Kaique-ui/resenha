import { esc } from '../core/dom.js';

/** Seleção de participantes a partir da turma (chips com aria-pressed). */
export function playerPicker(group, selected, { min, max }) {
  return `<fieldset class="picker"><legend>Quem joga <span class="muted">(${selected.length} de ${min}–${max})</span></legend>
    <div class="chips">${group.map((n) => `<button type="button" class="chip" data-pick="${esc(n)}" aria-pressed="${selected.includes(n)}">${esc(n)}</button>`).join('')}</div>
    <a class="small" href="#/turma">Editar turma</a></fieldset>`;
}
export function bindPicker(root, getSel, setSel) {
  root.querySelectorAll('[data-pick]').forEach((b) => b.onclick = () => {
    const n = b.dataset.pick, sel = getSel();
    setSel(sel.includes(n) ? sel.filter((x) => x !== n) : [...sel, n]);
  });
}

/** Grupo de opções exclusivas (radio estilizado). */
export function segmented(name, options, value, label) {
  return `<fieldset class="seg"><legend>${esc(label)}</legend><div class="segs">${options.map(([v, t, hint]) =>
    `<label class="segopt"><input type="radio" name="${name}" value="${esc(v)}" ${String(v) === String(value) ? 'checked' : ''}><span>${esc(t)}${hint ? `<small>${esc(hint)}</small>` : ''}</span></label>`).join('')}</div></fieldset>`;
}
export function toggle(name, checked, title, desc, disabled = false) {
  return `<label class="switch"><input type="checkbox" name="${name}" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''}><span><b>${esc(title)}</b>${desc ? `<small>${desc}</small>` : ''}</span></label>`;
}
export const hold = (act, label, cls = '', extra = '') => `<button class="btn hold ${cls}" data-hold data-act="${act}" ${extra}><span>${label}</span></button>`;
export const topbar = (left, right = '') => `<div class="topbar">${left}${right}</div>`;
