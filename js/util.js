import { splitPhrase } from './grade.js';

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/** 구절 안의 surface를 굵게 */
export function highlight(phrase, surface) {
  const p = splitPhrase(phrase, surface);
  if (!p.found) return esc(phrase);
  return `${esc(p.before)}<b>${esc(p.match)}</b>${esc(p.after)}`;
}

export function newSeed() {
  return Math.floor(Math.random() * 2 ** 32);
}
