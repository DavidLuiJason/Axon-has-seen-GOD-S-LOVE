// Runs one Python file in a fresh locked-down frame (opaque origin, no network, its own worker).
import {buildPythonFrameHtml, PythonFrameParent} from '../dist/runtime/pythonFrame.js';
const NAMES = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'];
const hex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha256 = async (bytes) => hex(await crypto.subtle.digest('SHA-256', bytes));
let pack;
let live; // the loaded Python frame, reused so each answer to input() is quick

async function loadPack() {
  if (pack) return pack;
  const report = await fetch('./size-report.json').then((r) => r.ok ? r.json() : null).catch(() => null);
  const base = report ? './' : '../node_modules/pyodide/';
  const assets = new Map(); const manifest = [];
  for (const name of NAMES) {
    const response = await fetch(base + name).catch(() => null);
    if (!response?.ok) throw new Error(`Python is not installed here: ${name} is missing (${response ? `status ${response.status}` : 'could not be fetched'}).`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const listed = report?.assets.find((asset) => asset.file === name);
    if (report && !listed) throw new Error(`Python file ${name} is not listed in the build report; refused.`);
    assets.set(name, bytes); manifest.push({name, bytes: listed?.bytes ?? bytes.length, sha256: listed?.sha256 ?? await sha256(bytes)});
  }
  return pack = {assets, manifest};
}

export async function listPythonFiles() { const {assets} = await loadPack(); return [...assets].map(([name, bytes]) => `${name} ${(bytes.length / 1048576).toFixed(1)} MB`); }

/** Returns {done, stop}. `done` always settles, also after stop(). */
export function startPython(source, files, onState, stdin = [], seed = 1) {
  let stopped;
  const stopSignal = new Promise((resolve) => { stopped = () => resolve({status: 'stopped', stdout: '', stderr: '', message: 'Stopped by user.'}); });
  const discard = () => { if (!live) return; removeEventListener('message', live.listen); live.frame.remove(); live = null; };
  const work = (async () => {
    if (!live) {
      onState('Loading Python…');
      const {assets, manifest} = await loadPack();
      const nonce = hex(crypto.getRandomValues(new Uint8Array(16)));
      const frame = document.createElement('iframe'); frame.setAttribute('sandbox', 'allow-scripts'); frame.hidden = true; frame.id = 'pythonFrame';
      let handler = () => {}; let ready; const isReady = new Promise((resolve) => { ready = resolve; });
      const listen = (event) => { if (event.source !== frame.contentWindow) return; if (event.data?.type === 'frame-ready' && event.data.nonce === nonce) ready(); else handler(event.data); };
      addEventListener('message', listen);
      live = {frame, listen};
      frame.srcdoc = buildPythonFrameHtml(nonce); document.body.append(frame);
      await isReady;
      live.parent = new PythonFrameParent({nonce, manifest, sha256, transport: {post: (message, transfer) => frame.contentWindow.postMessage(message, '*', transfer ?? []), onMessage: (next) => { handler = next; }, terminate: discard}});
      await live.parent.load(assets);
    }
    onState('Running Python…');
    // input() shows its prompt and answer like a terminal, and reports when it needs one more answer.
    const setup = [
      'import builtins, random, sys',
      `random.seed(${Math.trunc(seed)})`,
      'class AxonNeedsInput(BaseException): pass',
      'def _input(prompt=""):',
      '    line = sys.stdin.readline()',
      '    if not line:',
      '        print(prompt)',
      '        raise AxonNeedsInput()',
      '    print(str(prompt) + line.rstrip("\\n"))',
      '    return line.rstrip("\\n")',
      'builtins.input = _input',
    ].join('\n');
    // The setup runs through a wrapper so error line numbers stay those of the person's file.
    const wrapped = `exec(${JSON.stringify(setup)}, {})\nexec(compile(${JSON.stringify(source)}, "main", "exec"), {"__name__": "__main__"})`;
    const result = await live.parent.run(wrapped, {files, stdin, timeoutMs: 10000});
    if (result.status !== 'completed' && result.status !== 'failed') discard();
    return result;
  })().catch((error) => { discard(); throw error; });
  return {done: Promise.race([work, stopSignal]), stop: () => { stopped(); discard(); }};
}
