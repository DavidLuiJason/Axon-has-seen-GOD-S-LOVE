import test from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const check = (folder) => spawnSync('node', ['tools/check-skin.mjs', ...(folder ? [folder] : [])], { cwd: root, encoding: 'utf8' });
async function variant(edit) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'skin-'));
  const html = await readFile(path.join(root, 'ui/index.html'), 'utf8'); const css = await readFile(path.join(root, 'ui/workbench.css'), 'utf8');
  const [h, c] = edit(html, css); await writeFile(path.join(dir, 'index.html'), h); await writeFile(path.join(dir, 'workbench.css'), c);
  return dir;
}
const mustFail = async (name, edit, rule) => test(`the skin gate refuses: ${name}`, async () => {
  const dir = await variant(edit); const r = check(dir);
  assert.equal(r.status, 1, r.stdout); assert.match(r.stdout, new RegExp(`\\[${rule}\\]`)); await rm(dir, { recursive: true });
});
await mustFail('a removed id', (h, c) => [h.replace('id="runButton"', 'class="x"'), c], 'ids');
await mustFail('a new id', (h, c) => [h.replace('<body>', '<body><p id="extra">x</p>'), c], 'ids');
await mustFail('a changed data attribute', (h, c) => [h.replace('data-panel="jobs"', 'data-panel="job"'), c], 'data');
await mustFail('an inline handler', (h, c) => [h.replace('<body>', '<body><p onclick="x()">x</p>'), c], 'script');
await mustFail('a changed head', (h, c) => [h.replace('./workbench.css', './other.css'), c], 'head');
await mustFail('a new script', (h, c) => [h.replace('</body>', '<script>1</script></body>'), c], 'script');
await mustFail('a colour outside the palette', (h, c) => [h, `${c}\nbody{color:#12ab34}`], 'colour');
await mustFail('a colour function outside the palette', (h, c) => [h, `${c}\nbody{color:rgba(1,2,3,.5)}`], 'colour');
await mustFail('a font outside the list', (h, c) => [h, `${c}\nbody{font-family:Comic Sans MS}`], 'font');
await mustFail('a web address', (h, c) => [h.replace('<body>', '<body><a href="https://x.example">x</a>'), c], 'network');
await mustFail('a font download', (h, c) => [h, `@import url(x.css);\n${c}`], 'network');
await mustFail('a developer word', (h, c) => [h.replace('<body>', '<body><p>Powered by CodeMirror</p>'), c], 'words');

test('the checker does not mistake harmless words for developer words', async () => {
  const words = (out) => out.split('\n').filter((line) => line.includes('Developer word')).join('\n');
  const dir = await variant((h, c) => [h.replace('<body>', '<body><p>The list is empty, the output is optimal and the network is not used</p>'), c]);
  assert.equal(words(check(dir).stdout), words(check().stdout)); await rm(dir, { recursive: true });
});
test('once the new look is marked APPLIED, the live page must pass every static rule', async () => {
  const status = (await readFile(path.join(root, 'docs/AXON_CODE_SKIN_STATUS.txt'), 'utf8')).trim();
  if (!status.startsWith('APPLIED')) return;
  const r = check(); assert.equal(r.status, 0, r.stdout);
});
