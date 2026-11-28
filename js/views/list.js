import { esc } from '../util.js';

export function renderList(el, ctx, starOnly = false) {
  const { store } = ctx;
  let onlyStar = starOnly;
  const deckOrder = new Map(ctx.index.map((d, i) => [d.id, i]));
  const deckOf = (w) => w.id.split(':')[0];
  const words = ctx.words.slice().sort(
    (a, b) =>
      (deckOrder.get(deckOf(a)) ?? 0) - (deckOrder.get(deckOf(b)) ?? 0) ||
      (parseInt(a.passage, 10) || 0) - (parseInt(b.passage, 10) || 0) ||
      a.term.localeCompare(b.term),
  );

  function draw() {
    const shown = words.filter((w) => !onlyStar || store.status(w) === 'unknown');
    el.innerHTML = `
      <div class="list-head">
        <label class="check"><input type="checkbox" id="only" ${onlyStar ? 'checked' : ''}> ★만 보기</label>
        <span class="muted">${shown.length}개</span>
      </div>
      ${shown.length ? '' : '<p class="notice">모름 단어가 없어요.</p>'}
      <ul class="words">${shown
        .map((w) => {
          const unk = store.status(w) === 'unknown';
          return `<li class="word">
            <button class="star ${unk ? 'on' : ''}" data-id="${esc(w.id)}" aria-pressed="${unk}" aria-label="${esc(w.term)} 모름 표시">★</button>
            <div class="word-text"><b>${esc(w.term)}</b><span class="muted">${esc(w.meaning)}</span></div>
            <span class="qno">${esc(w.passage)}번</span>
          </li>`;
        })
        .join('')}</ul>`;
  }

  el.onchange = (e) => {
    if (e.target.id === 'only') {
      onlyStar = e.target.checked;
      draw();
    }
  };
  el.onclick = (e) => {
    const btn = e.target.closest('.star[data-id]');
    if (!btn) return;
    const w = ctx.word(btn.dataset.id);
    store.setStatus(w, store.status(w) === 'unknown' ? 'known' : 'unknown');
    draw();
  };
  draw();
}
