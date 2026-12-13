#!/usr/bin/env python3
"""Layout gate for a new look, on the BUILT page at a 412 x 915 phone size. Run after: node tools/build-ui.mjs"""
import pathlib, subprocess, sys, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[1]
server = subprocess.Popen([sys.executable, '-m', 'http.server', '8796', '--directory', str(ROOT / 'build/ui')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
problems = []
try:
    time.sleep(0.6)
    with sync_playwright() as p:
        browser = p.chromium.launch(); page = browser.new_page(viewport={'width': 412, 'height': 915}, device_scale_factor=2.625)
        page.goto('http://127.0.0.1:8796/index.html'); page.wait_for_selector('.cm-content')
        page.locator('#fileInput').set_input_files(files=[{'name': 'a.js', 'mimeType': 'text/plain', 'buffer': b'console.log(1)\n'}])
        page.locator('#fileTree').get_by_text('a.js', exact=True).click()
        def measure():
            return page.evaluate("""() => {
              const vw = innerWidth, vh = innerHeight, out = {small: [], offscreen: [], scrollX: document.documentElement.scrollWidth > vw + 1, scrollY: document.documentElement.scrollHeight > vh + 1};
              for (const el of document.querySelectorAll('button, input:not([type=file]), select, textarea, [role=button], summary')) {
                const r = el.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue;
                const label = el.id || el.textContent.trim().slice(0, 20);
                if (el.closest('.cm-editor')) continue;
                if (r.height < 44 || r.width < 44) out.small.push(`${label} ${Math.round(r.width)}x${Math.round(r.height)}`);
                if (r.right > vw + 1 || r.left < -1) out.offscreen.push(label);
              }
              const body = getComputedStyle(document.body);
              out.text = body.color; out.bg = body.backgroundColor; out.font = body.fontFamily.split(',')[0];
              return out;
            }""")
        first = measure()
        # a new look may move controls, never hide them
        for name in page.evaluate("""() => [...document.querySelectorAll('.topbar button, .mini-actions button, .sidebar-footer button, .toolbar button, .quicktools button, .panel-tab')].filter(e => !e.getBoundingClientRect().height || getComputedStyle(e).visibility === 'hidden').map(e => e.id || e.textContent.trim())"""):
            problems.append(f'Control is hidden: {name}')
        if first['scrollX']: problems.append('The page scrolls sideways.')
        if first['scrollY']: problems.append('The whole page scrolls up and down. Only the file list, editor and panels may scroll inside the fixed layout.')
        for item in first['small']: problems.append(f'Tap target under 44 px: {item}')
        for item in first['offscreen']: problems.append(f'Control outside the screen: {item}')
        if first['text'] not in ('rgb(236, 236, 236)', 'rgb(255, 255, 255)'): problems.append(f"Main text colour is {first['text']}, expected #ECECEC.")
        # typing must not move the layout (the Calculator rule)
        before = page.evaluate("() => [...document.querySelectorAll('#runButton,#stopButton,#saveButton,#testButton')].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y)]; })")
        page.locator('.cm-content').click(); page.keyboard.type('x' * 300)
        page.locator('#stdinInput').scroll_into_view_if_needed()
        after = page.evaluate("() => [...document.querySelectorAll('#runButton,#stopButton,#saveButton,#testButton')].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y)]; })")
        if before != after: problems.append(f'Typing moved the controls: {before} -> {after}')
        for panel in ['changes', 'problems', 'preview', 'resources', 'terminal', 'capabilities', 'jobs', 'output']:
            page.locator(f'[data-panel="{panel}"]').click(); page.wait_for_timeout(80)
            m = measure()
            if m['scrollX']: problems.append(f'The {panel} panel makes the page scroll sideways.')
            for item in m['offscreen']: problems.append(f'{panel}: control outside the screen: {item}')
        browser.close()
finally:
    server.terminate()
for line in dict.fromkeys(problems): print('-', line)
print('FAIL' if problems else 'PASS: layout gate', len(problems))
sys.exit(1 if problems else 0)
