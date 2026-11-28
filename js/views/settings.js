import { esc } from '../util.js';

const SET_KEYS = ['setCount', 'setSize', 'unknownRatio', 'allowRepeat'];

export function renderSettings(el, ctx) {
  const { store } = ctx;
  const s = store.settings;
  const pct = Math.round(s.unknownRatio * 100);

  el.innerHTML = `
    <form id="sf" class="settings">
      <fieldset>
        <legend>덱</legend>
        ${ctx.index
          .map(
            (d) => `<label class="check"><input type="checkbox" name="deck" value="${esc(d.id)}" ${s.decks.includes(d.id) ? 'checked' : ''}> ${esc(d.title)}</label>`,
          )
          .join('')}
      </fieldset>
      <fieldset>
        <legend>세트</legend>
        <label class="field"><span>세트 수</span><input type="number" name="setCount" min="1" max="50" inputmode="numeric" value="${s.setCount}"></label>
        <label class="field"><span>세트당 카드 수</span><input type="number" name="setSize" min="1" max="200" inputmode="numeric" value="${s.setSize}"></label>
        <label class="field col"><span>모름 비율 <output id="rv">${pct}%</output></span>
          <input type="range" name="unknownRatio" min="10" max="100" step="5" value="${pct}"></label>
        <label class="check"><input type="checkbox" name="allowRepeat" ${s.allowRepeat ? 'checked' : ''}> 모름 칸이 남으면 모름 단어를 다른 세트에 한 번 더 넣기</label>
      </fieldset>
      <fieldset>
        <legend>입력 모드</legend>
        <label class="check"><input type="checkbox" name="autoUnknownOnWrong" ${s.autoUnknownOnWrong ? 'checked' : ''}> 틀리면 자동으로 모름 ★ 표시</label>
      </fieldset>
      <button class="btn primary wide" type="submit">저장</button>
      <p class="muted center" id="msg" role="status"></p>
    </form>`;

  const form = el.querySelector('#sf');
  form.unknownRatio.oninput = () => {
    el.querySelector('#rv').textContent = `${form.unknownRatio.value}%`;
  };

  form.onsubmit = async (e) => {
    e.preventDefault();
    const decks = [...form.querySelectorAll('input[name=deck]:checked')].map((x) => x.value);
    if (!decks.length) {
      el.querySelector('#msg').textContent = '덱을 하나 이상 고르세요.';
      return;
    }
    const clamp = (v, lo, hi, d) => Math.min(hi, Math.max(lo, Math.floor(Number(v)) || d));
    const patch = {
      decks,
      setCount: clamp(form.setCount.value, 1, 50, 5),
      setSize: clamp(form.setSize.value, 1, 200, 25),
      unknownRatio: Number(form.unknownRatio.value) / 100,
      allowRepeat: form.allowRepeat.checked,
      autoUnknownOnWrong: form.autoUnknownOnWrong.checked,
    };
    const decksChanged = decks.slice().sort().join() !== s.decks.slice().sort().join();
    const setChanged = decksChanged || SET_KEYS.some((k) => patch[k] !== s[k]);

    store.saveSettings(patch);
    if (decksChanged) await ctx.reloadDecks();

    if (setChanged) {
      if (confirm('세트를 새로 만들까요?')) ctx.regenerate();
      else if (decksChanged) ctx.keepSetsForNewDecks();
    }
    renderSettings(el, ctx);
    el.querySelector('#msg').textContent = '저장했어요.';
  };
}
