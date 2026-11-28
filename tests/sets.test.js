import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSets, statusOf } from '../js/sets.js';

const mk = (n, initial, prefix = initial) =>
  Array.from({ length: n }, (_, i) => ({ id: `d:${i}:${prefix}${i}`, term: `${prefix}${i}`, initial }));

const opts = { setCount: 5, setSize: 25, unknownRatio: 0.3, allowRepeat: true };

test('진행 상황이 비어 있어도 initial 기준으로 모름/앎이 나뉜다', () => {
  const words = [...mk(10, 'unknown'), ...mk(40, 'known')];
  const { sets } = buildSets(words, {}, opts, 1);
  const unknownIds = new Set(words.filter((w) => w.initial === 'unknown').map((w) => w.id));
  for (const s of sets) {
    const u = s.filter((id) => unknownIds.has(id)).length;
    assert.ok(u >= 1, '세트마다 모름 단어가 들어간다');
    assert.ok(u <= Math.round(25 * 0.3));
  }
});

test('진행 상황의 status가 initial보다 우선한다', () => {
  const w = { id: 'a', initial: 'unknown' };
  assert.equal(statusOf(w, {}), 'unknown');
  assert.equal(statusOf(w, { a: { status: 'known' } }), 'known');
  assert.equal(statusOf(w, { a: { wrong: 3 } }), 'unknown');
});

test('모든 모름 단어가 최소 한 번 나온다', () => {
  for (const u of [1, 7, 20, 37]) {
    const words = [...mk(u, 'unknown'), ...mk(100, 'known')];
    const { sets } = buildSets(words, {}, opts, 42);
    const seen = new Set(sets.flat());
    for (const w of words.filter((x) => x.initial === 'unknown')) assert.ok(seen.has(w.id), `${u}개 중 ${w.id}`);
  }
});

test('한 세트에 같은 단어가 두 번 없다', () => {
  const words = [...mk(3, 'unknown'), ...mk(5, 'known')];
  const { sets } = buildSets(words, {}, { ...opts, setSize: 25 }, 7);
  for (const s of sets) assert.equal(new Set(s).size, s.length);
});

test('모름 단어가 모자랄 때 앎 단어로 채운다', () => {
  const words = [...mk(2, 'unknown'), ...mk(100, 'known')];
  const { sets } = buildSets(words, {}, opts, 3);
  assert.equal(sets.length, 5);
  for (const s of sets) assert.equal(s.length, 25);
});

test('앎 단어까지 모자라면 세트가 작아진다', () => {
  const words = [...mk(2, 'unknown'), ...mk(4, 'known')];
  const { sets } = buildSets(words, {}, opts, 3);
  for (const s of sets) assert.ok(s.length <= 6 && s.length >= 4);
});

test('모름 단어가 0개면 세트를 만들지 않는다', () => {
  const r = buildSets(mk(10, 'known'), {}, opts, 1);
  assert.deepEqual(r.sets, []);
  assert.equal(r.reason, 'no-unknown');
});

test('겹침 허용 시 틀린 횟수가 많은 단어가 먼저 한 번 더 나온다', () => {
  const words = [...mk(6, 'unknown'), ...mk(100, 'known')];
  const progress = { [words[4].id]: { wrong: 9 } };
  const { sets } = buildSets(words, progress, { setCount: 5, setSize: 10, unknownRatio: 0.2, allowRepeat: true }, 5);
  const count = (id) => sets.filter((s) => s.includes(id)).length;
  assert.equal(count(words[4].id), 2);
  const noRepeat = buildSets(words, progress, { setCount: 5, setSize: 10, unknownRatio: 0.2, allowRepeat: false }, 5);
  assert.equal(noRepeat.sets.filter((s) => s.includes(words[4].id)).length, 1);
});

test('같은 seed면 같은 결과, seed를 바꾸면 다른 결과', () => {
  const words = [...mk(15, 'unknown'), ...mk(80, 'known')];
  const a = buildSets(words, {}, opts, 123).sets;
  const b = buildSets(words, {}, opts, 123).sets;
  const c = buildSets(words, {}, opts, 124).sets;
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
});

test('모름 단어가 모름 칸보다 많으면 앎 칸을 쓰고, 넘치면 dropped로 알린다', () => {
  const words = [...mk(30, 'unknown'), ...mk(5, 'known')];
  const r = buildSets(words, {}, { setCount: 2, setSize: 10, unknownRatio: 0.3, allowRepeat: true }, 1);
  assert.equal(r.sets.flat().length, 20);
  assert.equal(r.dropped, 10);
});
