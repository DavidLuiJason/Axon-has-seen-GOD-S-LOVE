import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

// ChatGPT has no Node, so it uses tools/check_skin.py. Both checkers must give the same answer.
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const node = (folder) => spawnSync('node', ['tools/check-skin.mjs', ...(folder ? [folder] : [])], { cwd: root, encoding: 'utf8' });
const py = (folder) => spawnSync('python3', ['tools/check_skin.py', ...(folder ? [folder] : [])], { cwd: root, encoding: 'utf8' });
const variants = {
  'today': (h, c) => [h, c],
  'removed id': (h, c) => [h.replace('id="runButton"', 'class="x"'), c],
  'new id': (h, c) => [h.replace('<body>', '<body><p id="extra">x</p>'), c],
  'duplicate id': (h, c) => [h.replace('<body>', '<body><p id="runButton">x</p>'), c],
  'changed data': (h, c) => [h.replace('data-panel="jobs"', 'data-panel="job"'), c],
  'inline handler': (h, c) => [h.replace('<body>', '<body><p onclick="x()">x</p>'), c],
  'changed head': (h, c) => [h.replace('./workbench.css', './other.css'), c],
  'new script': (h, c) => [h.replace('</body>', '<script>1</script></body>'), c],
  'colour': (h, c) => [h, `${c}\nbody{color:#12ab34}`],
  'rgba': (h, c) => [h, `${c}\nbody{color:rgba(1,2,3,.5)}`],
  'font': (h, c) => [h, `${c}\nbody{font-family:Comic Sans MS}`],
  'address': (h, c) => [h.replace('<body>', '<body><a href="https://x.example">x</a>'), c],
  'import': (h, c) => [h, `@import url(x.css);\n${c}`],
  'word': (h, c) => [h.replace('<body>', '<body><p>Powered by CodeMirror</p>'), c],
  'image': (h, c) => [h.replace('<body>', '<body><img alt="">'), c],
  'style attribute': (h, c) => [h.replace('<body>', '<body><p style="color:#00ff00">x</p>'), c],
  'placeholder word': (h, c) => [h.replace('<body>', '<body><input placeholder="stdin here">'), c]
};
for (const [name, edit] of Object.entries(variants)) {
  test(`both skin checkers agree: ${name}`, async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'skinp-'));
    const [h, c] = edit(await readFile(path.join(root, 'ui/index.html'), 'utf8'), await readFile(path.join(root, 'ui/workbench.css'), 'utf8'));
    await writeFile(path.join(dir, 'index.html'), h); await writeFile(path.join(dir, 'workbench.css'), c);
    const a = node(dir); const b = py(dir);
    assert.equal(b.status, a.status); assert.equal(b.stdout, a.stdout); await rm(dir, { recursive: true });
  });
}
