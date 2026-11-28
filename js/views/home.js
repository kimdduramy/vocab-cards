import { esc, newSeed } from '../util.js';
import { statusOf } from '../sets.js';

export function renderHome(el, ctx) {
  const { store } = ctx;
  if (!ctx.words.length) {
    el.innerHTML = `<section class="empty"><p>선택한 덱에 단어가 없어요.</p><a class="btn" href="#/settings">설정에서 덱 고르기</a></section>`;
    return;
  }

  const isUnknown = (id) => statusOf(ctx.word(id), store.progress) === 'unknown';
  const unknownCount = ctx.words.filter((w) => isUnknown(w.id)).length;
  const data = ctx.currentSets();

  let html = `
    <section class="summary">
      <a class="stat" href="#/words/star"><span class="num">${unknownCount}</span><span>모름 ★</span></a>
      <a class="stat" href="#/words"><span class="num">${ctx.words.length - unknownCount}</span><span>앎</span></a>
    </section>`;

  if (data.reason === 'no-unknown') {
    html += `<p class="notice">모름 단어가 없어요.</p>`;
  } else {
    if (data.dropped > 0) {
      html += `<p class="notice">모름 단어 ${data.dropped}개는 자리가 모자라 세트에 못 넣었어요. 설정에서 세트 수나 카드 수를 늘려 보세요.</p>`;
    }
    html += `<ul class="sets">${data.sets
      .map((s, i) => {
        const ids = s.ids.filter((id) => ctx.byId.has(id));
        const uc = ids.filter(isUnknown).length;
        const fl = flashProgress(s.pos.flash, ids.length);
        const t = Math.min(s.pos.type || 0, ids.length);
        return `
        <li class="set">
          <div class="set-head"><strong>세트 ${i + 1}</strong><span class="muted">${ids.length}장 · 지금 모름 ${uc}</span></div>
          <div class="set-modes">
            <a class="mode" href="#/flash/${i}"><span>카드</span><span class="muted">${fl.label}</span><i style="--p:${fl.ratio}"></i></a>
            <a class="mode" href="#/type/${i}"><span>입력</span><span class="muted">${t} / ${ids.length}</span><i style="--p:${ids.length ? t / ids.length : 0}"></i></a>
          </div>
        </li>`;
      })
      .join('')}</ul>`;
  }

  html += `<button class="btn ghost wide" id="reshuffle" type="button">다시 섞기</button>
    <p class="muted center small">바뀐 모름 / 앎 표시는 다시 섞을 때 반영돼요.</p>`;
  el.innerHTML = html;

  el.querySelector('#reshuffle').addEventListener('click', () => {
    if (!confirm('세트를 새로 섞을까요? 진행 위치가 처음으로 돌아가요.')) return;
    store.saveSettings({ seed: newSeed() });
    ctx.regenerate();
    renderHome(el, ctx);
  });
}


/** 카드 모드 진행: 라운드가 있으면 "2R 3 / 8"처럼 보여 준다 */
function flashProgress(pos, n) {
  if (!pos || typeof pos !== 'object') return { label: `0 / ${n}`, ratio: 0 };
  if (pos.finished) return { label: '완료', ratio: 1 };
  const q = pos.queue?.length || n;
  const i = Math.min(pos.i || 0, q);
  return { label: `${pos.round > 1 ? `${pos.round}R ` : ''}${i} / ${q}`, ratio: q ? i / q : 0 };
}
