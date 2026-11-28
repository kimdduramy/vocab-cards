import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, mergeProgress, KEYS } from '../js/store.js';

test('병합: 한쪽만 바꾼 단어는 바꾼 쪽 값', () => {
  const a = { x: { status: 'known', updatedAt: 5, right: 1, wrong: 0 } };
  const b = { y: { status: 'unknown', updatedAt: 3, right: 0, wrong: 2 } };
  const m = mergeProgress(a, b);
  assert.deepEqual(m.x, a.x);
  assert.deepEqual(m.y, b.y);
});

test('병합: 양쪽 다 바꾸면 updatedAt이 최근인 쪽, right·wrong은 큰 값', () => {
  const a = { x: { status: 'known', updatedAt: 10, right: 5, wrong: 1 } };
  const b = { x: { status: 'unknown', updatedAt: 20, right: 2, wrong: 4 } };
  assert.deepEqual(mergeProgress(a, b).x, { status: 'unknown', updatedAt: 20, right: 5, wrong: 4 });
  assert.deepEqual(mergeProgress(b, a).x, { status: 'unknown', updatedAt: 20, right: 5, wrong: 4 });
});

test('병합: 횟수만 기록되고 상태가 없는 쪽은 상태를 덮지 않는다', () => {
  const a = { x: { right: 3, wrong: 0, updatedAt: 0 } };
  const b = { x: { status: 'known', updatedAt: 7, right: 1, wrong: 0 } };
  assert.deepEqual(mergeProgress(a, b).x, { status: 'known', updatedAt: 7, right: 3, wrong: 0 });
});

function memStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m };
}

test('상태가 실제로 바뀔 때만 updatedAt을 갱신한다', () => {
  const st = memStorage();
  const store = createStore(st);
  const w = { id: 'd:1:a', initial: 'unknown' };
  store.setStatus(w, 'unknown', 100);
  assert.equal(store.progress[w.id], undefined, 'initial과 같으면 기록하지 않는다');
  store.setStatus(w, 'known', 200);
  assert.equal(store.progress[w.id].updatedAt, 200);
  store.bump(w, 'wrong');
  assert.equal(store.progress[w.id].updatedAt, 200, 'bump는 updatedAt을 건드리지 않는다');
  assert.equal(store.progress[w.id].wrong, 1);
  assert.equal(JSON.parse(st.m.get(KEYS.progress))[w.id].status, 'known');
});
