/**
 * AXON Web: first search and native tab creation (MOCKED native browser, not an Android device).
 *
 * FakeNativeBrowser copies how EmbeddedWeb.java behaves: pages are only appended, the newest page becomes the
 * open one, "navigate" loads the address in the native OPEN page (not in "the tab the screen means"), and a state
 * event is sent whenever pages change. It can also send that event BEFORE the newTab reply arrives, which is
 * the ordering that used to add a stray blank screen tab.
 * These tests prove the screen-side logic. They do not prove anything about a real phone: see ANDROID_VERIFICATION.md.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { EmbeddedWebUiService, type EmbeddedPlugin, type EmbeddedReply, type EmbeddedStorage } from '../src/web/ui/embeddedWebService.ts';
import { WebSearchSubmitter, runWebSearch } from '../src/web/ui/webSearchSubmit.ts';

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

type Page = { url: string; title: string; loading: boolean };

class FakeNativeBrowser implements EmbeddedPlugin {
  pages: Page[] = [];
  active = -1;
  shown = false;
  calls: { command: string; args: Record<string, unknown> }[] = [];
  listeners = new Map<string, ((data: Record<string, unknown>) => void)[]>();
  /** Send the state event before the newTab reply (the race). */
  stateBeforeReply = false;
  replyDelayMs = 0;
  /** A command that answers with this error instead of working. */
  failWith = new Map<string, EmbeddedReply>();
  rejectWith = new Map<string, unknown>();
  throwWith = new Map<string, unknown>();
  hangOn = new Set<string>();

  async embed(options: { command: string; args?: Record<string, unknown> }): Promise<EmbeddedReply> {
    const { command } = options; const args = options.args ?? {};
    this.calls.push({ command, args });
    if (this.throwWith.has(command)) throw this.throwWith.get(command);
    if (this.hangOn.has(command)) return new Promise<EmbeddedReply>(() => undefined);
    if (this.replyDelayMs > 0) await wait(this.replyDelayMs);
    if (this.rejectWith.has(command)) throw this.rejectWith.get(command);
    const failure = this.failWith.get(command);
    if (failure) return failure;
    switch (command) {
      case 'newTab': {
        this.pages.push({ url: String(args.url ?? ''), title: '', loading: Boolean(args.url) });
        this.active = this.pages.length - 1;
        if (this.stateBeforeReply) this.emitState(); else setTimeout(() => this.emitState(), 0);
        return { ok: true, index: this.pages.length - 1 };
      }
      case 'switchTab': this.active = Number(args.index); this.emitState(); return { ok: true };
      case 'navigate': {
        const page = this.pages[this.active];
        if (!page) return { ok: false, message: 'There is no open page.' };
        page.url = String(args.url); page.loading = true; return { ok: true };
      }
      case 'closeTab': this.pages.splice(Number(args.index), 1); this.active = this.pages.length ? Math.min(this.active, this.pages.length - 1) : -1; return { ok: true };
      case 'rect': this.shown = true; return { ok: true };
      case 'hide': this.shown = false; return { ok: true };
      default: return { ok: true };
    }
  }
  async addListener(name: string, listener: (data: Record<string, unknown>) => void) { this.listeners.set(name, [...(this.listeners.get(name) ?? []), listener]); return { remove: async () => undefined }; }
  rows() { return this.pages.map((p, index) => ({ index, url: p.url, title: p.title, loading: p.loading, progress: 100, canGoBack: false, canGoForward: false, desktop: false })); }
  emitState() { this.emit('embedState', { tabs: this.rows(), active: this.active, shown: this.shown }); }
  emit(name: string, data: Record<string, unknown>) { for (const l of this.listeners.get(name) ?? []) l(data); }
  count(command: string) { return this.calls.filter((c) => c.command === command).length; }
  last(command: string) { return [...this.calls].reverse().find((c) => c.command === command); }
}

class MemoryStorage implements EmbeddedStorage {
  data = new Map<string, string>();
  getItem(key: string) { return this.data.get(key) ?? null; }
  setItem(key: string, value: string) { this.data.set(key, value); }
}

async function make(storage: EmbeddedStorage | null = null, options: ConstructorParameters<typeof EmbeddedWebUiService>[2] = {}) {
  const native = new FakeNativeBrowser();
  const web = new EmbeddedWebUiService(native, storage, { thumbnailDelayMs: 5, guard: false, ...options });
  await wait(0);
  return { native, web };
}
const viewport = { x: 0, y: 80, width: 400, height: 600 };

test('the first Web search creates exactly one native page, maps it to the one open tab and shows it in the viewport', async () => {
  const { native, web } = await make();
  web.setViewportRect(viewport); // the screen only reports a rectangle once a tab is open; harmless before
  const result = await runWebSearch(web, 'google');
  assert.equal(result.ok, true);
  await wait(10);
  assert.equal(native.count('newTab'), 1, 'one native page');
  assert.equal(native.pages.length, 1);
  assert.equal(web.getState().tabs.length, 1, 'no extra screen tab');
  assert.equal(web.getState().activeTabId, web.getState().tabs[0]?.id);
  assert.equal(native.pages[0]?.url, 'https://www.google.com/search?q=google');
  assert.equal(native.shown, true, 'the page is shown in the viewport rectangle');
  assert.deepEqual(native.last('rect')?.args, viewport);
});

test('the query is loaded in the tab it was typed for, even when the native browser has a different page open', async () => {
  const { native, web } = await make();
  await runWebSearch(web, 'a.example.com');
  await web.newTab('normal');
  await runWebSearch(web, 'b.example.com');
  await wait(10);
  const [tabA, tabB] = web.getState().tabs;
  assert.equal(native.pages.length, 2);
  // A website pop-up (or anything native) leaves the OTHER page open natively while the screen still shows tab B:
  native.active = 0;
  await web.switchTab(tabB?.id ?? ''); await wait(10);
  native.active = 0; // native drifts away again before the next search
  const again = await runWebSearch(web, 'c.example.com');
  assert.equal(again.ok, true);
  assert.equal(native.pages[1]?.url, 'https://c.example.com', 'tab B\'s page got the new address');
  assert.equal(native.pages[0]?.url, 'https://a.example.com', 'tab A\'s page was left alone');
  assert.notEqual(tabA?.id, tabB?.id);
});

test('no stray blank tab appears when the native state event arrives BEFORE the newTab reply', async () => {
  const { native, web } = await make();
  native.stateBeforeReply = true;
  assert.equal((await runWebSearch(web, 'shop.example.com')).ok, true);
  await wait(10);
  assert.equal(web.getState().tabs.length, 1, 'still exactly one screen tab');
  assert.equal(native.pages.length, 1);
  const tab = web.getState().tabs[0];
  assert.equal(tab?.url, 'https://shop.example.com');
  // the held event was replayed after the page was mapped, so the tab shows the native page state:
  native.pages[0]!.title = 'Shop'; native.pages[0]!.loading = false; native.emitState();
  assert.deepEqual([web.getState().tabs[0]?.title, web.getState().tabs[0]?.loading], ['Shop', false]);
  assert.equal(web.getState().tabs.length, 1);
});

test('viewport changes while a page is being created do not create a second native page', async () => {
  const storage = new MemoryStorage();
  const first = await make(storage);
  await runWebSearch(first.web, 'a.example.com');
  await wait(450); // the saved state is written after a short pause
  const second = await make(storage); // a restart: the tab is restored but has no native page yet
  second.native.replyDelayMs = 15;
  assert.equal(second.web.getState().tabs.length, 1);
  // keyboard and layout changes report a new rectangle several times in a row:
  second.web.setViewportRect({ ...viewport, height: 600 });
  second.web.setViewportRect({ ...viewport, height: 560 });
  second.web.setViewportRect({ ...viewport, height: 520 });
  const id = second.web.getState().tabs[0]?.id ?? '';
  await second.web.switchTab(id);
  await wait(120);
  assert.equal(second.native.count('newTab'), 1, 'exactly one native page for the restored tab');
  assert.equal(second.native.pages.length, 1);
  assert.deepEqual(second.native.last('rect')?.args, { ...viewport, height: 520 }, 'the newest rectangle wins');
});

test('a first search that starts while the tab sync is still running still creates one page', async () => {
  const { native, web } = await make();
  native.replyDelayMs = 10;
  await web.newTab('normal');                       // starts a native sync (not waited for)
  web.setViewportRect(viewport);                    // starts another
  const searching = runWebSearch(web, 'news.example.com');
  web.setViewportRect({ ...viewport, height: 500 }); // and another, while the search is under way
  assert.equal((await searching).ok, true);
  await wait(80);
  assert.equal(native.count('newTab'), 1);
  assert.equal(web.getState().tabs.length, 1);
  assert.equal(native.pages[0]?.url, 'https://news.example.com');
});

test('native failures reach the caller as readable messages and the next try works with no duplicate page', async () => {
  const { native, web } = await make();
  native.failWith.set('newTab', { ok: false, message: 'Too many tabs are open.' });
  const refused = await runWebSearch(web, 'a.example.com');
  assert.deepEqual(refused, { ok: false, message: 'Too many tabs are open.' });
  native.failWith.clear();

  native.rejectWith.set('newTab', new Error('The embedded browser failed: bridge closed'));
  const rejected = await runWebSearch(web, 'a.example.com');
  assert.ok(!rejected.ok && /bridge closed/.test(rejected.message), JSON.stringify(rejected));
  native.rejectWith.clear();

  native.throwWith.set('newTab', 'plugin not implemented');
  const thrown = await runWebSearch(web, 'a.example.com');
  assert.ok(!thrown.ok && /plugin not implemented/.test(thrown.message), JSON.stringify(thrown));
  native.throwWith.clear();

  native.pages.length = 0; // nothing was really created by the failed tries
  const worked = await runWebSearch(web, 'a.example.com');
  assert.equal(worked.ok, true);
  await wait(10);
  assert.equal(native.pages.length, 1);
  assert.equal(web.getState().tabs.length, 1, 'the failed tries did not leave extra screen tabs');
  assert.equal(web.getState().tabs[0]?.url, 'https://a.example.com');
});

test('a native browser that never answers gives a visible "did not answer" error instead of freezing the search', async () => {
  const { native, web } = await make(null, { commandTimeoutMs: 40 });
  native.hangOn.add('newTab');
  const submitter = new WebSearchSubmitter();
  const seen: string[] = [];
  const busy: boolean[] = [];
  const outcome = await submitter.submit('slow.example.com', web, { onBusyChange: (b) => busy.push(b), onError: (m) => seen.push(m) });
  assert.equal(outcome.status, 'error');
  assert.match(seen[0] ?? '', /did not answer/);
  assert.deepEqual(busy, [true, false], 'the search state always ends');
  assert.equal(submitter.isBusy, false);
});

test('a navigation failure on an existing page is reported and the page state stays as it was', async () => {
  const { native, web } = await make();
  await runWebSearch(web, 'a.example.com');
  await wait(10);
  native.failWith.set('navigate', { ok: false, message: 'There is no open page.' });
  const failed = await runWebSearch(web, 'b.example.com');
  assert.ok(!failed.ok && /no open page/.test(failed.message));
  assert.equal(web.getState().tabs[0]?.url, 'https://a.example.com', 'the tab still shows the page that is really open');
});

test('page state and the open tab stay in step with the native browser', async () => {
  const { native, web } = await make();
  await runWebSearch(web, 'a.example.com');
  await web.newTab('normal');
  await runWebSearch(web, 'b.example.com');
  await wait(10);
  const [a, b] = web.getState().tabs;
  assert.equal(web.getState().activeTabId, b?.id);
  assert.equal(native.active, 1);
  native.pages[1]!.title = 'Bee'; native.pages[1]!.loading = false; native.emitState();
  assert.equal(web.getState().tabs[1]?.title, 'Bee');
  await web.switchTab(a?.id ?? ''); await wait(10);
  assert.equal(web.getState().activeTabId, a?.id);
  assert.equal(native.active, 0, 'the native page shown is the open tab\'s page');
  // a state event that was sent just before the switch must not pull the screen back to the old tab
  const pending = web.switchTab(b?.id ?? '');
  native.active = 0; native.emitState();
  await pending; await wait(10);
  assert.equal(web.getState().activeTabId, b?.id);
  assert.equal(native.active, 1);
});

test('back, forward, reload, stop and tab switching still work after the first search', async () => {
  const { native, web } = await make();
  await runWebSearch(web, 'a.example.com');
  await web.goBack(); await web.goForward(); await web.reload(); await web.stop();
  assert.deepEqual(native.calls.map((c) => c.command).slice(-4), ['back', 'forward', 'reload', 'stop']);
  await web.newTab('normal'); await runWebSearch(web, 'b.example.com'); await wait(10);
  const [a] = web.getState().tabs;
  await web.switchTab(a?.id ?? ''); await wait(10);
  assert.deepEqual(native.last('switchTab')?.args, { index: 0 });
  await web.closeTab(a?.id ?? ''); await wait(10);
  assert.deepEqual(native.last('closeTab')?.args, { index: 0 });
  assert.equal(native.pages.length, 1);
  assert.equal(web.getState().tabs.length, 1);
});

test('closing a tab while another page is being created keeps the tab-to-page mapping correct', async () => {
  const { native, web } = await make();
  await runWebSearch(web, 'a.example.com');
  await web.newTab('normal');
  await runWebSearch(web, 'b.example.com');
  const [a, b] = web.getState().tabs;
  native.replyDelayMs = 10;
  await web.newTab('normal');
  const search = runWebSearch(web, 'c.example.com'); // creating page 3
  const closing = web.closeTab(a?.id ?? '');          // closing page 1 at the same time
  await Promise.all([search, closing]); await wait(60);
  assert.equal(native.pages.length, 2);
  assert.deepEqual(native.pages.map((p) => p.url), ['https://b.example.com', 'https://c.example.com']);
  const tabs = web.getState().tabs;
  assert.deepEqual(tabs.map((t) => t.url), ['https://b.example.com', 'https://c.example.com']);
  assert.equal(tabs[0]?.id, b?.id);
});
