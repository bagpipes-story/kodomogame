// syntax.test.js — すべての js が 文法エラーなしで よめるかを しらべる
// なぜ: 画面（ui）の ファイルは ほかの テストが よみこまない ので、変数名の 重なりの ような まちがいで
//       アプリが まるごと 開かなく なっても 気づけなかった（v0.44.0 の 作業中に おきた）
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = [join(ROOT, 'sw.js')];
(function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.js')) files.push(p);
  }
})(join(ROOT, 'js'));

const bad = [];
for (const f of files) {
  try {
    execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
  } catch (e) {
    bad.push(`${relative(ROOT, f)}: ${String(e.stderr).split('\n').find((l) => l.includes('Error')) || e.message}`);
  }
}
assert.deepEqual(bad, []);
console.log(`syntax.test.js: all passed (${files.length} files)`);
