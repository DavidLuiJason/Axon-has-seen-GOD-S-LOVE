// Builds the AXON Code page into public/axon-code so the app can show it.
// It never stops the app build: on failure the Code screen shows the reason instead.
import { execSync } from 'node:child_process';
import { appendFileSync, cpSync, existsSync, mkdirSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';

const code = 'axon-code';
const out = 'public/axon-code';
const summary = (line) => { console.log(line); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${line}\n`); };
const run = (command) => execSync(command, { cwd: code, stdio: 'inherit' });

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
try {
  if (!process.env.AXON_CODE_SKIP_INSTALL) {
    try { run('npm ci --include=dev --no-audit --no-fund'); } catch { run('npm install --include=dev --no-audit --no-fund'); }
  }
  run('npm run build');
  run('node tools/build-ui.mjs');
  // Python ships inside the app (owner 2026-12-14, replaces decision D2).
  cpSync(`${code}/build/ui`, out, { recursive: true });
  if (!existsSync(`${out}/python_stdlib.zip`)) throw new Error('The Python files are missing from the build.');
  if (!existsSync(`${out}/index.html`)) throw new Error('The build produced no page.');
  mkdirSync('public/docs', { recursive: true });
  copyFileSync(`${code}/docs/CAPABILITY_REGISTRY.json`, 'public/docs/CAPABILITY_REGISTRY.json');
  summary('AXON Code page: OK');
} catch (error) {
  const reason = String(error?.message ?? error).replace(/[&<>]/g, ' ').slice(0, 600);
  writeFileSync(`${out}/index.html`, `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="background:#121315;color:#ececec;font-family:sans-serif;padding:24px"><h2>AXON Code did not build</h2><p>Send this to your developer:</p><pre style="white-space:pre-wrap">${reason}</pre>`);
  console.log('::warning::AXON Code page did not build.');
  summary(`AXON Code page: FAILED (${reason})`);
}
