#!/usr/bin/env node
// Static gate for a new look of the AXON Code page. Only index.html and workbench.css may change.
// Usage: node tools/check-skin.mjs [folder]        (default: ui/)   node tools/check-skin.mjs --write-baseline
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const baselinePath = path.join(root, 'docs/AXON_CODE_SKIN_BASELINE.json');
const PALETTE = new Set(['#121315', '#141517', '#18191c', '#ececec', '#8e9094', '#9a9b9f', '#d0d2d6', '#e85a3c', '#ff6849', '#ff7455', '#f0f0f0', '#231a19', '#e0b4a8', '#ffffff', '#fff', '#000000', '#000']);
const ALPHA = [/^rgba?\(\s*255\s*,\s*255\s*,\s*255\s*(,\s*[\d.]+\s*)?\)$/, /^rgba?\(\s*0\s*,\s*0\s*,\s*0\s*(,\s*[\d.]+\s*)?\)$/, /^rgba?\(\s*232\s*,\s*90\s*,\s*60\s*(,\s*[\d.]+\s*)?\)$/];
const FONTS = new Set(['plus jakarta sans', 'cormorant garamond', 'system-ui', '-apple-system', 'sans-serif', 'serif', 'ui-monospace', 'sfmono-regular', 'menlo', 'consolas', 'monospace', 'georgia']);
const WORDS = ['codemirror', 'xterm', 'indexeddb', 'opaque', 'webview', 'worker', 'pyodide', 'iframe', 'stdin', 'standard input', 'provider', 'pty', 'sandbox', 'content security', 'csp', 'host process', 'python3 tools', 'round 12', 'standalone', 'browser profile', 'independent development', 'workbench', 'ui thread', 'registry'];

// One signature form shared with tools/check_skin.py (which uses only the Python standard library).
const signature = (el) => `${el.tagName.toLowerCase()}|${[...el.attributes].map((a) => `${a.name}=${a.value}`).sort().join(';')}|${el.tagName === 'SCRIPT' ? el.textContent.replace(/\s+/g, ' ').trim() : ''}`;
const describe = (document) => {
  const ids = {};
  for (const el of document.querySelectorAll('[id]')) ids[el.id] = `${el.tagName.toLowerCase()}${el.getAttribute('type') ? `:${el.getAttribute('type')}` : ''}`;
  const data = {};
  for (const el of document.querySelectorAll('*')) for (const attr of el.attributes) if (attr.name.startsWith('data-')) { const key = `${attr.name}=${attr.value}`; data[key] = (data[key] ?? 0) + 1; }
  const head = [...document.head.children].filter((el) => el.tagName !== 'TITLE' && !(el.tagName === 'META' && el.getAttribute('name') === 'theme-color')).map(signature);
  const scripts = [...document.body.querySelectorAll('script')].map(signature);
  return { ids, data, head, scripts };
};
const visibleText = (document) => {
  const out = [];
  const clone = document.body.cloneNode(true); for (const s of clone.querySelectorAll('script,style')) s.remove();
  out.push(clone.textContent.replace(/\s+/g, ' '));
  for (const el of document.querySelectorAll('[placeholder],[aria-label],[title]')) for (const a of ['placeholder', 'aria-label', 'title']) if (el.hasAttribute(a)) out.push(el.getAttribute(a));
  return out.join(' | ').toLowerCase();
};

const arg = process.argv[2];
const folder = !arg || arg.startsWith('--') ? path.join(root, 'ui') : path.resolve(arg);
const html = await readFile(path.join(folder, 'index.html'), 'utf8');
const css = await readFile(path.join(folder, 'workbench.css'), 'utf8');
const document = new JSDOM(html).window.document;

if (arg === '--write-baseline') {
  const original = describe(new JSDOM(await readFile(path.join(root, 'ui/index.html'), 'utf8')).window.document);
  await writeFile(baselinePath, `${JSON.stringify(original, null, 2)}\n`);
  console.log(`baseline written: ${Object.keys(original.ids).length} ids`); process.exit(0);
}

const problems = [];
const bad = (rule, text) => problems.push({ rule, text });
const baseline = JSON.parse(await readFile(baselinePath, 'utf8'));
const now = describe(document);

if (arg && !arg.startsWith('--')) {
  const extra = (await readdir(folder)).filter((name) => !['index.html', 'workbench.css'].includes(name));
  if (extra.length) bad('files', `Only index.html and workbench.css may be delivered. Extra: ${extra.join(', ')}`);
}
for (const [id, kind] of Object.entries(baseline.ids)) { if (!(id in now.ids)) bad('ids', `Missing id "${id}" (${kind}). Every id must stay, even if hidden.`); else if (now.ids[id] !== kind) bad('ids', `Id "${id}" changed from <${kind}> to <${now.ids[id]}>.`); }
for (const id of Object.keys(now.ids)) if (!(id in baseline.ids)) bad('ids', `New id "${id}". Do not add ids.`);
const seen = [...document.querySelectorAll('[id]')].map((el) => el.id); for (const id of new Set(seen.filter((x, i) => seen.indexOf(x) !== i))) bad('ids', `Id "${id}" appears more than once.`);
for (const key of [...new Set([...Object.keys(baseline.data), ...Object.keys(now.data)])].sort()) if ((baseline.data[key] ?? 0) !== (now.data[key] ?? 0)) bad('data', `Attribute ${key} appears ${now.data[key] ?? 0} time(s); it must appear ${baseline.data[key] ?? 0}.`);
if (JSON.stringify(now.head) !== JSON.stringify(baseline.head)) bad('head', 'The <head> scripts, import map and stylesheet links must not change (only <title> and theme-color may).');
if (JSON.stringify(now.scripts) !== JSON.stringify(baseline.scripts)) bad('script', 'The <script> tags at the end of <body> must stay exactly as they are, and no others may be added.');
for (const el of document.querySelectorAll('*')) for (const attr of el.attributes) if (/^on/i.test(attr.name)) bad('script', `Inline handler ${attr.name} on <${el.tagName.toLowerCase()}>.`);
if (/https?:\/\//i.test(html) || /https?:\/\//i.test(css)) bad('network', 'No web addresses in the page or style.');
if (/@import|url\(/i.test(css)) bad('network', 'No @import or url() in the style. No images or font downloads.');
if (document.querySelector('img,link[rel=preload],video,audio,canvas')) bad('assets', 'No images or media. Use text and Lucide-style inline icons only.');

const palette = (source, where) => {
  for (const m of source.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) if (!PALETTE.has(m[0].toLowerCase())) bad('colour', `${where}: ${m[0]} is not an AXON colour.`);
  for (const m of source.matchAll(/\b(?:rgba?|hsla?)\([^)]*\)/gi)) if (!ALPHA.some((rule) => rule.test(m[0]))) bad('colour', `${where}: ${m[0]} is not an AXON colour.`);
};
palette(css, 'workbench.css'); palette([...document.querySelectorAll('[style]')].map((el) => el.getAttribute('style')).join(' '), 'style attributes');
for (const m of css.matchAll(/font-family\s*:\s*([^;}]+)/gi)) for (const name of m[1].split(',').map((n) => n.trim().replace(/^["']|["']$/g, '').toLowerCase())) if (name && !FONTS.has(name)) bad('font', `Font "${name}" is not allowed.`);
const text = visibleText(document);
for (const word of WORDS) if (new RegExp(`(^|[^a-z])${word.replace(/ /g, '\\s+')}([^a-z]|$)`).test(text)) bad('words', `Developer word on screen: "${word}". Say it in plain words.`);
if (!/prefers-reduced-motion/.test(css) && /animation|transition/.test(css)) bad('motion', 'Animations need a prefers-reduced-motion rule.');

const byRule = problems.reduce((acc, p) => ((acc[p.rule] ??= []).push(p.text), acc), {});
for (const [rule, list] of Object.entries(byRule)) { console.log(`\n[${rule}] ${list.length}`); for (const line of [...new Set(list)].slice(0, 25)) console.log(`  - ${line}`); }
console.log(problems.length ? `\nFAIL: ${problems.length} problem(s)` : '\nPASS: the page follows every static rule');
process.exit(problems.length ? 1 : 0);
