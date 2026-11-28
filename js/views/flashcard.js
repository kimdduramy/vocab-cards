import { esc, highlight } from '../util.js';

export function renderFlashcard(el, ctx, idx) {
  const set = ctx.getSet(idx);
  if (!set) return ctx.go('#/');
  const { store } = ctx;
  const ids = set.ids;
  let i = Math.min(set.pos.flash || 0, ids.length);
  let flipped = false;

  const next = () => {
    i++;
    flipped = false;
    ctx.saveSetPos(idx, 'flash', i);
    draw();
  };

  function drawDone() {
    const left = ids.filter((id) => store.status(ctx.word(id)) === 'unknown').length;
    el.innerHTML = `
      <div class="bar"><a href="#/" class="back">← 세트 목록</a></div>
      <section class="done">
        <h2>세트 ${idx + 1} 끝!</h2>
        <p>이 세트에 모름 ★ ${left}개가 남았어요.</p>
        <div class="stack">
          <a class="btn primary" href="#/type/${idx}">입력 모드로 확인하기</a>
          <button class="btn" id="again" type="button">카드 처음부터</button>
          <a class="btn ghost" href="#/">세트 목록</a>
        </div>
      </section>`;
    el.querySelector('#again').onclick = () => {
      i = 0;
      ctx.saveSetPos(idx, 'flash', 0);
      draw();
    };
  }

  function draw() {
    if (i >= ids.length) return drawDone();
    const w = ctx.word(ids[i]);
    const unk = store.status(w) === 'unknown';
    el.innerHTML = `
      <div class="bar"><a href="#/" class="back">← 세트 목록</a><span>세트 ${idx + 1} · ${i + 1} / ${ids.length}</span></div>
      <div class="meter"><i style="--p:${i / ids.length}"></i></div>
      <div class="card ${flipped ? 'flipped' : ''}" id="card" role="button" tabindex="0" aria-label="카드 뒤집기">
        <span class="qno">${esc(w.passage)}번</span>
        <button class="star ${unk ? 'on' : ''}" id="star" type="button" aria-pressed="${unk}" aria-label="모름 표시">★</button>
        ${
          flipped
            ? `<div class="face back-face">
                 <p class="term-sm">${esc(w.term)}</p>
                 <p class="meaning">${esc(w.meaning)}</p>
                 <p class="phrase">${highlight(w.phrase, w.surface)}</p>
                 <p class="phrase-ko">${esc(w.phraseKo)}</p>
               </div>`
            : `<div class="face front-face"><p class="term">${esc(w.term)}</p><p class="hint">탭해서 뜻 보기</p></div>`
        }
      </div>
      <div class="actions">
        <button class="btn mark-unknown" data-s="unknown" type="button">모름</button>
        <button class="btn mark-known" data-s="known" type="button">앎</button>
      </div>`;

    const card = el.querySelector('#card');
    const flip = () => {
      flipped = !flipped;
      draw();
    };
    card.onclick = flip;
    card.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        flip();
      }
    };
    el.querySelector('#star').onclick = (e) => {
      e.stopPropagation();
      store.setStatus(w, unk ? 'known' : 'unknown');
      draw();
    };
    el.querySelectorAll('.actions .btn').forEach((b) => {
      b.onclick = () => {
        store.setStatus(w, b.dataset.s);
        next();
      };
    });
  }

  draw();
}
