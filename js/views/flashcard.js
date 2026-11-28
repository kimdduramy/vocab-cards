import { esc, highlight } from '../util.js';
import { shuffle } from '../sets.js';

const SWIPE_X = 70; // 이만큼 옆으로 밀면 카드를 넘긴다
const STRIP = 52; // 커버를 내렸을 때 남는 띠 높이

// 넘기는 방식
// - 아래 절반은 커버로 뜻을 가린다. 커버를 아래로 끌어내리면(또는 탭하면) 뜻이 보인다.
// - 왼쪽으로 밀면 다음 카드. 커버를 내린 채 넘기면 앎, 덮은 채 넘기면 모름.
// - 세트를 한 바퀴 돌면 모름으로 넘긴 단어만 모아 다음 라운드를 한다.
export function renderFlashcard(el, ctx, idx) {
  const set = ctx.getSet(idx);
  if (!set) return ctx.go('#/');
  const { store } = ctx;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const fresh = () => ({ round: 1, queue: set.ids.slice(), i: 0, results: {}, manual: {}, finished: false });
  let st = (() => {
    const p = set.pos.flash;
    if (!p || typeof p !== 'object' || !Array.isArray(p.queue)) return fresh();
    const queue = p.queue.filter((id) => ctx.byId.has(id));
    return { ...fresh(), ...p, queue, i: Math.min(p.i || 0, queue.length) };
  })();
  const save = () => ctx.saveSetPos(idx, 'flash', st);

  function drawRoundEnd() {
    const again = st.queue.filter((id) => st.results[id] !== 'known');
    if (!again.length) {
      st.finished = true;
      save();
      return drawDone();
    }
    el.innerHTML = `
      <div class="bar"><a href="#/" class="back">← 세트 목록</a><span>${st.round}라운드 끝</span></div>
      <section class="done">
        <h2>${st.round}라운드 끝</h2>
        <p>모름으로 넘긴 ${again.length}개를 다시 볼게요.</p>
        <div class="stack">
          <button class="btn primary" id="next" type="button">${st.round + 1}라운드 시작</button>
          <a class="btn ghost" href="#/">세트 목록</a>
        </div>
      </section>`;
    el.querySelector('#next').onclick = () => {
      st = { ...fresh(), round: st.round + 1, queue: shuffle(again, Math.random) };
      save();
      draw();
    };
  }

  function drawDone() {
    const left = set.ids.filter((id) => store.status(ctx.word(id)) === 'unknown').length;
    el.innerHTML = `
      <div class="bar"><a href="#/" class="back">← 세트 목록</a></div>
      <section class="done">
        <h2>세트 ${idx + 1} 끝!</h2>
        <p>${st.round}라운드 만에 모두 넘겼어요.${left ? ` 이 세트에 모름 ★ ${left}개가 있어요.` : ''}</p>
        <div class="stack">
          <a class="btn primary" href="#/type/${idx}">입력 모드로 확인하기</a>
          <button class="btn" id="again" type="button">카드 처음부터</button>
          <a class="btn ghost" href="#/">세트 목록</a>
        </div>
      </section>`;
    el.querySelector('#again').onclick = () => {
      st = fresh();
      save();
      draw();
    };
  }

  function draw() {
    if (st.finished) return drawDone();
    if (st.i >= st.queue.length) return drawRoundEnd();

    const w = ctx.word(st.queue[st.i]);
    const unk = store.status(w) === 'unknown';
    let coverOpen = st.results[w.id] === 'known'; // 이전 카드로 돌아오면 그때 상태로 보여 준다

    el.innerHTML = `
      <div class="bar"><a href="#/" class="back">← 세트 목록</a><span>${st.round > 1 ? `${st.round}라운드 · ` : ''}${st.i} / ${st.queue.length}</span></div>
      <div class="fc-card" id="card" tabindex="0" aria-label="${esc(w.term)} 카드. 아래 화살표로 뜻 보기, 오른쪽 화살표로 다음 카드">
        <div class="fc-top">
          <span class="qno">${esc(w.passage)}번</span>
          <button class="star ${unk ? 'on' : ''}" id="star" type="button" aria-pressed="${unk}" aria-label="모름 표시">★</button>
          <p class="term">${esc(w.term)}</p>
          <p class="fc-verdict" id="verdict" aria-live="polite"></p>
        </div>
        <div class="fc-bottom">
          <div class="fc-answer">
            <p class="meaning">${esc(w.meaning)}</p>
            <p class="phrase">${highlight(w.phrase, w.surface)}</p>
            <p class="phrase-ko">${esc(w.phraseKo)}</p>
          </div>
          <div class="fc-cover" id="cover" aria-hidden="true">
            <div class="cover-open">모르는 단어면 다시 덮기 <span class="chev up">⌃</span></div>
            <div class="cover-closed">
              <span class="chev">⌄</span>
              <p>뜻을 먼저 떠올려 보세요.<br>막히면 커버를 내려 확인해요.</p>
            </div>
          </div>
        </div>
      </div>
      <p class="fc-help">← 밀어서 다음 카드 · 이전 카드는 →</p>`;

    const card = el.querySelector('#card');
    const cover = el.querySelector('#cover');
    const verdict = el.querySelector('#verdict');
    const maxY = () => cover.offsetHeight - STRIP;

    const setCover = (open) => {
      coverOpen = open;
      cover.style.transition = '';
      cover.style.transform = '';
      cover.classList.toggle('open', open);
      const manual = st.manual[w.id];
      verdict.textContent = manual
        ? `★ 직접 표시: ${manual === 'unknown' ? '모름' : '앎'}으로 넘어가요`
        : open
          ? '이대로 넘기면 앎 · 다음 라운드에서 빠져요'
          : '';
    };
    setCover(coverOpen);

    const forward = () => {
      const result = st.manual[w.id] || (coverOpen ? 'known' : 'unknown');
      store.setStatus(w, result);
      st.results[w.id] = result;
      const go = () => {
        st.i++;
        save();
        draw();
      };
      if (reduceMotion) return go();
      card.style.transition = 'transform .2s ease-in, opacity .2s ease-in';
      card.style.transform = 'translateX(-115%) rotate(-6deg)';
      card.style.opacity = '0';
      setTimeout(go, 190);
    };
    const back = () => {
      if (st.i === 0) return snap();
      st.i--;
      save();
      draw();
    };
    const snap = () => {
      card.style.transition = 'transform .2s ease';
      card.style.transform = '';
    };

    // 끌기: 가로면 카드 넘기기, 세로면 커버 올리고 내리기, 움직임이 없으면 탭
    let drag = null;
    card.onpointerdown = (e) => {
      if (e.target.closest('#star') || e.button > 0) return;
      drag = { x: e.clientX, y: e.clientY, axis: null, onCover: !!e.target.closest('#cover') };
      card.setPointerCapture(e.pointerId);
    };
    card.onpointermove = (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.axis && Math.hypot(dx, dy) > 8) drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (drag.axis === 'x') {
        card.style.transition = 'none';
        card.style.transform = `translateX(${dx}px) rotate(${dx / 40}deg)`;
      } else if (drag.axis === 'y') {
        const y = Math.min(maxY(), Math.max(0, (coverOpen ? maxY() : 0) + dy));
        cover.style.transition = 'none';
        cover.style.transform = `translateY(${y}px)`;
      }
    };
    card.onpointerup = (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      const { axis, onCover } = drag;
      drag = null;
      if (!axis) {
        if (onCover) setCover(!coverOpen);
      } else if (axis === 'x') {
        if (dx < -SWIPE_X) forward();
        else if (dx > SWIPE_X) back();
        else snap();
      } else {
        if (dy > 40) setCover(true);
        else if (dy < -40) setCover(false);
        else setCover(coverOpen);
      }
    };
    card.onpointercancel = () => {
      drag = null;
      snap();
      setCover(coverOpen);
    };

    card.onkeydown = (e) => {
      const keys = {
        ArrowRight: forward,
        ArrowLeft: back,
        ArrowDown: () => setCover(true),
        ArrowUp: () => setCover(false),
        ' ': () => setCover(!coverOpen),
      };
      if (keys[e.key]) {
        e.preventDefault();
        keys[e.key]();
      }
    };

    el.querySelector('#star').onclick = (e) => {
      e.stopPropagation();
      const next = store.status(w) === 'unknown' ? 'known' : 'unknown';
      store.setStatus(w, next);
      st.manual[w.id] = next;
      const star = e.currentTarget;
      star.classList.toggle('on', next === 'unknown');
      star.setAttribute('aria-pressed', String(next === 'unknown'));
      setCover(coverOpen);
    };

    card.focus({ preventScroll: true });
  }

  draw();
}
