// 화면 전환과 초기화
import { createStore } from './store.js';
import { buildSets } from './sets.js';
import { newSeed, esc } from './util.js';
import { renderHome } from './views/home.js';
import { renderList } from './views/list.js';
import { renderFlashcard } from './views/flashcard.js';
import { renderTyping } from './views/typing.js';
import { renderSettings } from './views/settings.js';

const el = document.getElementById('app');
const store = createStore();

async function fetchJSON(path) {
  const res = await fetch(path, { cache: 'no-cache' }); // 상대 경로만 쓴다 (Pages는 /vocab-cards/ 아래)
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

const ctx = {
  store,
  index: [], // data/index.json의 덱 목록
  words: [], // 선택한 덱의 단어
  byId: new Map(),

  word(id) {
    return this.byId.get(id);
  },

  deckKey() {
    return store.settings.decks.slice().sort().join(',');
  },

  async reloadDecks() {
    const idx = await fetchJSON('data/index.json');
    this.index = idx.decks || [];
    const ids = this.index.map((d) => d.id);
    let chosen = store.settings.decks.filter((id) => ids.includes(id));
    if (!chosen.length) chosen = ids;
    if (chosen.join() !== store.settings.decks.join()) store.saveSettings({ decks: chosen });

    const decks = await Promise.all(
      this.index.filter((d) => chosen.includes(d.id)).map((d) => fetchJSON(`data/${d.file}`)),
    );
    this.words = decks.flatMap((d) => d.words || []);
    this.byId = new Map(this.words.map((w) => [w.id, w]));
  },

  /** 저장해 둔 세트를 쓴다. 상태가 바뀌어도 진행 중인 세트는 그대로 둔다 */
  currentSets() {
    const saved = store.loadSets();
    if (saved && saved.deckKey === this.deckKey()) return saved;
    return this.regenerate();
  },

  regenerate() {
    const s = store.settings;
    const r = buildSets(this.words, store.progress, s, s.seed);
    const data = {
      seed: s.seed,
      deckKey: this.deckKey(),
      createdAt: Date.now(),
      reason: r.reason || null,
      dropped: r.dropped,
      sets: r.sets.map((ids) => ({ ids, pos: { flash: 0, type: 0 } })),
    };
    store.saveSets(data);
    return data;
  },

  /** 데이터 파일에서 빠진 단어는 건너뛴다 */
  getSet(i) {
    const s = this.currentSets().sets[i];
    if (!s) return null;
    return { ...s, ids: s.ids.filter((id) => this.byId.has(id)) };
  },

  saveSetPos(i, mode, pos) {
    const data = store.loadSets();
    if (!data?.sets[i]) return;
    data.sets[i].pos[mode] = pos;
    store.saveSets(data);
  },

  keepSetsForNewDecks() {
    const data = store.loadSets();
    if (!data) return;
    data.deckKey = this.deckKey();
    store.saveSets(data);
  },

  go(hash) {
    location.hash = hash;
  },
};

function route() {
  const [, name = '', param] = location.hash.replace(/^#/, '').split('/');
  document.querySelectorAll('.top nav a').forEach((a) => {
    a.classList.toggle('active', a.getAttribute('href') === `#/${name}`);
  });
  el.onclick = el.onchange = el.oninput = el.onsubmit = el.onkeydown = null; // 이전 화면의 핸들러 정리
  window.scrollTo(0, 0);
  document.body.dataset.view = name || 'home';
  switch (name) {
    case 'words':
      return renderList(el, ctx, param === 'star');
    case 'flash':
      return renderFlashcard(el, ctx, Number(param));
    case 'type':
      return renderTyping(el, ctx, Number(param));
    case 'settings':
      return renderSettings(el, ctx);
    default:
      return renderHome(el, ctx);
  }
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch((e) => console.warn('서비스 워커 등록 실패', e));
  // 새 버전이 설치되면 알려 준다 (처음 설치할 때는 알리지 않는다)
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || document.querySelector('.update-bar')) return;
    const bar = document.createElement('button');
    bar.type = 'button';
    bar.className = 'update-bar';
    bar.textContent = '새 버전이 준비됐어요. 눌러서 새로 고침';
    bar.onclick = () => location.reload();
    document.body.append(bar);
  });
  // 기기가 저장 공간을 정리할 때 진행 상황이 지워지지 않게 요청한다
  navigator.storage?.persist?.().catch(() => {});
}

async function init() {
  registerServiceWorker();
  if (!store.settings.seed) store.saveSettings({ seed: newSeed() });
  try {
    await ctx.reloadDecks();
  } catch (e) {
    el.innerHTML = `<section class="empty"><p>단어 파일을 불러오지 못했어요.</p><p class="muted">${esc(e.message)}</p></section>`;
    return;
  }
  window.addEventListener('hashchange', route);
  route();
}

init();
