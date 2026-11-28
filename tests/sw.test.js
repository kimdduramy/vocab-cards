// 앱 파일을 추가하고 sw.js의 APP_FILES에 넣는 것을 잊으면 오프라인에서 깨진다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const sw = readFileSync(join(root, 'sw.js'), 'utf8');
const listed = [...sw.match(/const APP_FILES = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

const walk = (dir) =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`],
  );

test('앱 파일이 모두 APP_FILES에 있다', () => {
  const files = ['index.html', 'manifest.webmanifest', ...walk('css'), ...walk('js'), ...walk('icons')];
  for (const f of files) assert.ok(listed.includes(f), `sw.js APP_FILES에 없음: ${f}`);
});

test('APP_FILES의 파일이 모두 있고 상대 경로다', () => {
  for (const f of listed) {
    assert.ok(!f.startsWith('/'), `/로 시작하는 경로: ${f}`);
    if (f !== './') assert.ok(existsSync(join(root, f)), `없는 파일: ${f}`);
  }
});

test('manifest는 상대 경로를 쓴다', () => {
  const m = JSON.parse(readFileSync(join(root, 'manifest.webmanifest'), 'utf8'));
  assert.equal(m.start_url, './');
  assert.equal(m.scope, './');
  for (const i of m.icons) {
    assert.ok(!i.src.startsWith('/'));
    assert.ok(existsSync(join(root, i.src)), i.src);
  }
});

test('CACHE_VERSION이 있다', () => {
  assert.match(sw, /const CACHE_VERSION = '[^']+';/);
});
