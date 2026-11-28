import { esc } from '../util.js';
import { isCorrect, splitPhrase } from '../grade.js';

export function renderTyping(el, ctx, idx) {
  const set = ctx.getSet(idx);
  if (!set) return ctx.go('#/');
  const { store } = ctx;
  const ids = set.ids;
  let i = Math.min(set.pos.type || 0, ids.length);
  let result = null; // { ok, input }
  let score = { right: 0, wrong: 0 };

  function drawDone() {
    el.innerHTML = `
      <div class="bar"><a href="#/" class="back">← 세트 목록</a></div>
      <section class="done">
        <h2>세트 ${idx + 1} 입력 끝!</h2>
        ${score.right + score.wrong ? `<p>이번에 맞힘 ${score.right} · 틀림 ${score.wrong}</p>` : ''}
        <div class="stack">
          <button class="btn primary" id="again" type="button">처음부터 다시</button>
          <a class="btn" href="#/flash/${idx}">카드 모드</a>
          <a class="btn ghost" href="#/">세트 목록</a>
        </div>
      </section>`;
    el.querySelector('#again').onclick = () => {
      i = 0;
      score = { right: 0, wrong: 0 };
      ctx.saveSetPos(idx, 'type', 0);
      draw();
    };
  }

  function draw() {
    if (i >= ids.length) return drawDone();
    const w = ctx.word(ids[i]);
    const unk = store.status(w) === 'unknown';
    const p = splitPhrase(w.phrase, w.surface);
    const blank = result
      ? `<span class="blank filled">${esc(p.match || w.surface)}</span>`
      : `<span class="blank" aria-label="빈칸">______</span>`;
    const others = w.answers.filter((a) => a.toLowerCase() !== String(w.surface).toLowerCase());

    // 입력칸을 맨 위에 둬서 키보드가 가리지 않게 한다
    el.innerHTML = `
      <div class="bar"><a href="#/" class="back">← 세트 목록</a><span>세트 ${idx + 1} · ${i + 1} / ${ids.length}</span></div>
      <form class="type-form" id="f" autocomplete="off">
        <input id="ans" type="text" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="${result ? 'next' : 'done'}"
          placeholder="영어로 입력" aria-label="정답 입력" value="${esc(result?.input ?? '')}" ${result ? 'readonly' : ''}>
        <button class="btn primary" type="submit">${result ? '다음' : '확인'}</button>
      </form>
      ${
        result
          ? `<div class="result ${result.ok ? 'ok' : 'bad'}" role="status">
               <strong>${result.ok ? '정답!' : '틀렸어요'}</strong>
               <span>정답: <b>${esc(w.surface)}</b>${others.length ? ` · 또는 ${others.map(esc).join(', ')}` : ''}</span>
               ${!result.ok && store.settings.autoUnknownOnWrong ? '<span class="muted small">모름 ★으로 표시했어요</span>' : ''}
             </div>`
          : ''
      }
      <div class="card question">
        <span class="qno">${esc(w.passage)}번</span>
        <button class="star ${unk ? 'on' : ''}" id="star" type="button" aria-pressed="${unk}" aria-label="모름 표시">★</button>
        <div class="face">
          <p class="meaning">${esc(w.meaning)}</p>
          <p class="phrase">${p.found ? `${esc(p.before)}${blank}${esc(p.after)}` : blank}</p>
          ${result ? `<p class="phrase-ko">${esc(w.phraseKo)}</p>` : ''}
        </div>
      </div>`;

    const input = el.querySelector('#ans');
    input.focus({ preventScroll: true });

    el.querySelector('#f').onsubmit = (e) => {
      e.preventDefault();
      if (result) {
        result = null;
        i++;
        ctx.saveSetPos(idx, 'type', i);
        return draw();
      }
      const value = input.value;
      if (!value.trim()) return;
      const ok = isCorrect(value, w.answers);
      if (ok) {
        store.bump(w, 'right'); // 정답이어도 상태는 바꾸지 않는다
        score.right++;
      } else {
        store.bump(w, 'wrong');
        score.wrong++;
        if (store.settings.autoUnknownOnWrong) store.setStatus(w, 'unknown');
      }
      result = { ok, input: value };
      draw();
    };

    el.querySelector('#star').onclick = () => {
      store.setStatus(w, unk ? 'known' : 'unknown');
      const keep = input.value;
      draw();
      if (!result) el.querySelector('#ans').value = keep;
    };
  }

  draw();
}
