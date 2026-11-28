// 저장소의 덱 파일이 규칙을 지키는지 (validate.py가 생기기 전 임시 검사)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isCorrect } from '../js/grade.js';

const root = new URL('../data/', import.meta.url);
const index = JSON.parse(readFileSync(new URL('index.json', root)));

for (const d of index.decks) {
  test(`덱 ${d.id}`, () => {
    const deck = JSON.parse(readFileSync(new URL(d.file, root)));
    assert.equal(deck.id, d.id);
    const ids = new Set();
    let unknown = 0;
    for (const w of deck.words) {
      for (const k of ['id', 'term', 'meaning', 'answers', 'phrase', 'surface', 'phraseKo', 'passage', 'initial']) {
        assert.ok(w[k] !== undefined && w[k] !== '', `${w.id}: ${k} 없음`);
      }
      assert.ok(!ids.has(w.id), `id 중복: ${w.id}`);
      ids.add(w.id);
      assert.ok(w.id.startsWith(`${deck.id}:${w.passage}:`), `id 규칙: ${w.id}`);
      assert.ok(['unknown', 'known'].includes(w.initial), `${w.id}: initial`);
      if (w.initial === 'unknown') unknown++;
      assert.ok(w.phrase.trim().split(/\s+/).length <= 8, `${w.id}: 구절 8단어 초과`);
      assert.ok(w.phrase.toLowerCase().includes(w.surface.toLowerCase()), `${w.id}: 구절에 surface 없음`);
      assert.ok(w.answers.length > 0, `${w.id}: answers 비어 있음`);
      assert.ok(isCorrect(w.surface, w.answers), `${w.id}: answers에 surface가 없음`);
    }
    assert.ok(unknown >= 1, 'unknown 단어가 1개 이상');
  });
}
