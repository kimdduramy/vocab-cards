// 기기 저장소 읽기/쓰기와 병합 (설계 §5.3)

export const KEYS = {
  progress: 'vocab.progress.v1',
  settings: 'vocab.settings.v1',
  sets: 'vocab.sets.v1', // 진행 중인 세트 (단어 id 목록과 위치)
};

export const DEFAULT_SETTINGS = {
  decks: [],
  setCount: 5,
  setSize: 25,
  unknownRatio: 0.3,
  allowRepeat: true,
  autoUnknownOnWrong: true,
  seed: 0,
  updatedAt: 0, // 동기화할 때 설정 전체를 비교하는 기준
};

/**
 * 단어별로 updatedAt이 더 최근인 쪽의 상태를 쓰고, right·wrong은 큰 값을 쓴다.
 * (두 기기에서 각각 틀린 횟수는 합쳐지지 않고 큰 쪽만 남는다. 개인용이라 감수한다.)
 */
export function mergeProgress(a = {}, b = {}) {
  const out = {};
  for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[id];
    const y = b[id];
    if (!x || !y) {
      out[id] = { ...(x || y) };
      continue;
    }
    const newer = (y.updatedAt || 0) > (x.updatedAt || 0) ? y : x;
    const rec = {
      updatedAt: newer.updatedAt || 0,
      right: Math.max(x.right || 0, y.right || 0),
      wrong: Math.max(x.wrong || 0, y.wrong || 0),
    };
    const status = newer.status ?? x.status ?? y.status;
    if (status) rec.status = status;
    out[id] = rec;
  }
  return out;
}

export function createStore(storage = globalThis.localStorage) {
  const read = (key, fallback) => {
    try {
      const v = storage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch {
      return fallback;
    }
  };
  const write = (key, value) => {
    try {
      storage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn('저장 실패', e);
    }
  };

  let progress = read(KEYS.progress, {});
  let settings = { ...DEFAULT_SETTINGS, ...read(KEYS.settings, {}) };

  return {
    get progress() {
      return progress;
    },
    get settings() {
      return settings;
    },

    status(word) {
      return progress[word.id]?.status ?? word.initial ?? 'known';
    },

    /** 상태가 실제로 바뀔 때만 updatedAt을 갱신한다 */
    setStatus(word, status, now = Date.now()) {
      if (this.status(word) === status) return;
      const rec = progress[word.id] || { right: 0, wrong: 0 };
      progress = { ...progress, [word.id]: { ...rec, status, updatedAt: now } };
      write(KEYS.progress, progress);
    },

    /** right 또는 wrong을 1 올린다. 상태와 updatedAt은 건드리지 않는다 */
    bump(word, field) {
      const rec = progress[word.id] || { right: 0, wrong: 0, updatedAt: 0 };
      progress = { ...progress, [word.id]: { ...rec, [field]: (rec[field] || 0) + 1 } };
      write(KEYS.progress, progress);
    },

    saveSettings(patch, now = Date.now()) {
      settings = { ...settings, ...patch, updatedAt: now };
      write(KEYS.settings, settings);
    },

    loadSets() {
      return read(KEYS.sets, null);
    },
    saveSets(data) {
      write(KEYS.sets, data);
    },
  };
}
