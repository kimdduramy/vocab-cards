import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isCorrect, normalize, splitPhrase } from '../js/grade.js';

test('" Construed. "는 construed로 정답', () => {
  assert.equal(isCorrect(' Construed. ', ['construed']), true);
});

test('called upon to는 answers에 있으면 정답', () => {
  const answers = ['called upon to', 'be called upon to'];
  assert.equal(isCorrect('called   upon to', answers), true);
  assert.equal(isCorrect('Be called upon to', answers), true);
});

test('construd는 오답', () => {
  assert.equal(isCorrect('construd', ['construed']), false);
});

test('빈 입력은 오답', () => {
  assert.equal(isCorrect('   ', ['a']), false);
  assert.equal(normalize('  Hello  World!? '), 'hello world');
});

test('구절에서 surface를 찾아 나눈다', () => {
  const p = splitPhrase('it can be construed in different ways', 'construed');
  assert.deepEqual(p, { before: 'it can be ', match: 'construed', after: ' in different ways', found: true });
  assert.equal(splitPhrase('abc', 'x').found, false);
});
