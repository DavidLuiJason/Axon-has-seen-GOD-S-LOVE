#!/usr/bin/env python3
"""Static gate for a new look of the AXON Code page (Python standard library only; same rules as check-skin.mjs).
Usage: python3 tools/check_skin.py [folder]      (default: ui/)"""
import json, os, re, sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PALETTE = {'#121315', '#141517', '#18191c', '#ececec', '#8e9094', '#9a9b9f', '#d0d2d6', '#e85a3c', '#ff6849', '#ff7455', '#f0f0f0', '#231a19', '#e0b4a8', '#ffffff', '#fff', '#000000', '#000'}
ALPHA = [re.compile(r'^rgba?\(\s*255\s*,\s*255\s*,\s*255\s*(,\s*[\d.]+\s*)?\)$', re.I), re.compile(r'^rgba?\(\s*0\s*,\s*0\s*,\s*0\s*(,\s*[\d.]+\s*)?\)$', re.I), re.compile(r'^rgba?\(\s*232\s*,\s*90\s*,\s*60\s*(,\s*[\d.]+\s*)?\)$', re.I)]
FONTS = {'plus jakarta sans', 'cormorant garamond', 'system-ui', '-apple-system', 'sans-serif', 'serif', 'ui-monospace', 'sfmono-regular', 'menlo', 'consolas', 'monospace', 'georgia'}
WORDS = ['codemirror', 'xterm', 'indexeddb', 'opaque', 'webview', 'worker', 'pyodide', 'iframe', 'stdin', 'standard input', 'provider', 'pty', 'sandbox', 'content security', 'csp', 'host process', 'python3 tools', 'round 12', 'standalone', 'browser profile', 'independent development', 'workbench', 'ui thread', 'registry']
VOID = {'meta', 'link', 'input', 'br', 'hr', 'img', 'source', 'area', 'base', 'col', 'embed', 'track', 'wbr', 'param'}


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.ids, self.data, self.head, self.scripts, self.attr_texts = [], {}, {}, [], [], []
        self.id_list, self.handlers, self.bad_tags, self.styles = [], [], set(), []
        self.body_text, self.in_head, self.in_body, self.cur_script, self.title = [], False, False, None, False

    @staticmethod
    def sig(tag, attrs, text=''):
        pairs = sorted(f'{k}={"" if v is None else v}' for k, v in attrs)
        return f'{tag}|{";".join(pairs)}|{re.sub(chr(92) + "s+", " ", text).strip() if tag == "script" else ""}'

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'head': self.in_head = True
        if tag == 'body': self.in_body = True
        if 'id' in a:
            self.id_list.append(a['id']); self.ids[a['id']] = tag + (f':{a["type"]}' if a.get('type') else '')
        for k, v in attrs:
            if k.startswith('data-'): key = f'{k}={"" if v is None else v}'; self.data[key] = self.data.get(key, 0) + 1
            if re.match(r'^on', k, re.I): self.handlers.append((k, tag))
            if k in ('placeholder', 'aria-label', 'title') and v is not None: self.attr_texts.append(v)
            if k == 'style' and v: self.styles.append(v)
        if tag in ('img', 'video', 'audio', 'canvas') or (tag == 'link' and a.get('rel') == 'preload'): self.bad_tags.add(tag)
        if tag == 'title': self.title = True
        if tag == 'script':
            self.cur_script = {'tag': tag, 'attrs': attrs, 'text': '', 'head': self.in_head and not self.in_body}
        elif self.in_head and not self.in_body and tag in ('meta', 'link', 'style'):
            if not (tag == 'meta' and a.get('name') == 'theme-color'): self.head.append(self.sig(tag, attrs))
        self.stack.append(tag)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag in self.stack: self.stack.pop()

    def handle_endtag(self, tag):
        if tag == 'head': self.in_head = False
        if tag == 'title': self.title = False
        if tag == 'script' and self.cur_script:
            s = self.cur_script; sig = self.sig('script', s['attrs'], s['text'])
            (self.head if s['head'] else self.scripts).append(sig); self.cur_script = None
        if tag in self.stack:
            while self.stack and self.stack.pop() != tag: pass

    def handle_data(self, data):
        if self.cur_script is not None: self.cur_script['text'] += data
        elif self.in_body and 'style' not in self.stack: self.body_text.append(data)
        elif self.in_head and 'style' in self.stack: pass


def describe(html):
    p = Page(); p.feed(html); p.close(); return p


def main():
    arg = sys.argv[1] if len(sys.argv) > 1 else None
    folder = os.path.join(ROOT, 'ui') if not arg or arg.startswith('--') else os.path.abspath(arg)
    html = open(os.path.join(folder, 'index.html'), encoding='utf-8').read()
    css = open(os.path.join(folder, 'workbench.css'), encoding='utf-8').read()
    page = describe(html)
    baseline = json.load(open(os.path.join(ROOT, 'docs/AXON_CODE_SKIN_BASELINE.json'), encoding='utf-8'))
    problems = []
    bad = lambda rule, text: problems.append((rule, text))
    if arg and not arg.startswith('--'):
        extra = [n for n in os.listdir(folder) if n not in ('index.html', 'workbench.css')]
        if extra: bad('files', f'Only index.html and workbench.css may be delivered. Extra: {", ".join(extra)}')
    for i, kind in baseline['ids'].items():
        if i not in page.ids: bad('ids', f'Missing id "{i}" ({kind}). Every id must stay, even if hidden.')
        elif page.ids[i] != kind: bad('ids', f'Id "{i}" changed from <{kind}> to <{page.ids[i]}>.')
    for i in page.ids:
        if i not in baseline['ids']: bad('ids', f'New id "{i}". Do not add ids.')
    for i in sorted({x for x in page.id_list if page.id_list.count(x) > 1}): bad('ids', f'Id "{i}" appears more than once.')
    for key in sorted(set(baseline['data']) | set(page.data)):
        if baseline['data'].get(key, 0) != page.data.get(key, 0): bad('data', f'Attribute {key} appears {page.data.get(key, 0)} time(s); it must appear {baseline["data"].get(key, 0)}.')
    if page.head != baseline['head']: bad('head', 'The <head> scripts, import map and stylesheet links must not change (only <title> and theme-color may).')
    if page.scripts != baseline['scripts']: bad('script', 'The <script> tags at the end of <body> must stay exactly as they are, and no others may be added.')
    for k, t in page.handlers: bad('script', f'Inline handler {k} on <{t}>.')
    if re.search(r'https?://', html, re.I) or re.search(r'https?://', css, re.I): bad('network', 'No web addresses in the page or style.')
    if re.search(r'@import|url\(', css, re.I): bad('network', 'No @import or url() in the style. No images or font downloads.')
    if page.bad_tags: bad('assets', 'No images or media. Use text and Lucide-style inline icons only.')

    def palette(source, where):
        for m in re.finditer(r'#[0-9a-fA-F]{3,8}\b', source):
            if m.group(0).lower() not in PALETTE: bad('colour', f'{where}: {m.group(0)} is not an AXON colour.')
        for m in re.finditer(r'\b(?:rgba?|hsla?)\([^)]*\)', source, re.I):
            if not any(r.match(m.group(0)) for r in ALPHA): bad('colour', f'{where}: {m.group(0)} is not an AXON colour.')
    palette(css, 'workbench.css'); palette(' '.join(page.styles), 'style attributes')
    for m in re.finditer(r'font-family\s*:\s*([^;}]+)', css, re.I):
        for name in (n.strip().strip('"\'').lower() for n in m.group(1).split(',')):
            if name and name not in FONTS: bad('font', f'Font "{name}" is not allowed.')
    text = (re.sub(r'\s+', ' ', ''.join(page.body_text)) + ' | ' + ' | '.join(page.attr_texts)).lower()
    for w in WORDS:
        if re.search(r'(^|[^a-z])' + w.replace(' ', r'\s+') + r'([^a-z]|$)', text): bad('words', f'Developer word on screen: "{w}". Say it in plain words.')
    if not re.search(r'prefers-reduced-motion', css) and re.search(r'animation|transition', css): bad('motion', 'Animations need a prefers-reduced-motion rule.')

    by = {}
    for rule, t in problems: by.setdefault(rule, []).append(t)
    for rule, items in by.items():
        print(f'\n[{rule}] {len(items)}')
        for line in list(dict.fromkeys(items))[:25]: print(f'  - {line}')
    print(f'\nFAIL: {len(problems)} problem(s)' if problems else '\nPASS: the page follows every static rule')
    sys.exit(1 if problems else 0)


main()
