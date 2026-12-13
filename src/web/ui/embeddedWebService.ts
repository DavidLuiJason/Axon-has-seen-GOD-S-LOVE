/**
 * The real AXON Web service for a phone. It reuses the tested tab, group, history, bookmark and download model of the
 * preview service and replaces everything that touches a page with calls to the embedded native browser.
 * Normal tabs show real pages. Incognito and stealth tabs stay screen-only (coming soon) until their flags are on.
 */
import { MockWebUiService, titleOf, toUrl } from './mockWebUiService.ts';
import type {
  WebClearable, WebGroup, WebResult, WebShareAction, WebTab, WebTabKind, WebViewportRect,
} from './webUiTypes.ts';

export type EmbeddedReply = Readonly<{ ok?: boolean; message?: string; [key: string]: unknown }>;
export interface EmbeddedPlugin {
  embed(options: { command: string; args?: Record<string, unknown> }): Promise<EmbeddedReply>;
  addListener(eventName: string, listener: (data: Record<string, unknown>) => void): Promise<{ remove: () => Promise<void> | void }> | { remove: () => Promise<void> | void };
}
export interface EmbeddedStorage { getItem(key: string): string | null; setItem(key: string, value: string): void }

type NativeRow = { index: number; url: string; title: string; loading: boolean; canGoBack: boolean; canGoForward: boolean; desktop: boolean };
const KEY = 'axon.web.state.v1';
const ok = <T>(value: T): WebResult<T> => Object.freeze({ ok: true as const, value });
const no = (reason: 'coming-soon' | 'not-available' | 'invalid' | 'failed', message: string): WebResult<never> => Object.freeze({ ok: false as const, reason, message });
const isRows = (value: unknown): value is NativeRow[] => Array.isArray(value);

export type EmbeddedServiceOptions = Readonly<{ delay?: (ms: number) => Promise<void>; thumbnailDelayMs?: number; guard?: boolean; commandTimeoutMs?: number }>;

/** How long the screen waits for one native command before reporting that the browser did not answer. */
const DEFAULT_COMMAND_TIMEOUT_MS = 15000;

export class EmbeddedWebUiService extends MockWebUiService {
  private readonly plugin: EmbeddedPlugin;
  private readonly storage: EmbeddedStorage | null;
  private readonly nativeOrder: string[] = [];
  private readonly options: EmbeddedServiceOptions;
  private persistTimer: ReturnType<typeof setTimeout> | null = null;
  private thumbTimer: ReturnType<typeof setTimeout> | null = null;
  private guardCleanup: (() => void) | null = null;
  private lastInteractive: boolean | null = null;
  private lastHistoryUrl = new Map<string, string>();
  private restoring = true;
  // Native pages are created and mapped to screen tabs strictly one job at a time (see exclusive()).
  private nativeChain: Promise<unknown> = Promise.resolve();
  private pendingJobs = 0;
  private queuedSync: Promise<void> | null = null;
  private creating = 0;
  private deferredNativeState: Record<string, unknown> | null = null;

  constructor(plugin: EmbeddedPlugin, storage: EmbeddedStorage | null, options: EmbeddedServiceOptions = {}) {
    super();
    this.plugin = plugin; this.storage = storage; this.options = options;
    this.restore();
    this.restoring = false;
    void this.listen();
  }

  // ---------- persistence (normal tabs, groups, history, bookmarks) ----------
  private restore(): void {
    if (!this.storage) return;
    try {
      const raw = this.storage.getItem(KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as { tabs?: unknown[]; groups?: unknown[]; active?: string | null; history?: unknown[]; bookmarks?: unknown[]; closed?: unknown[]; counter?: number };
      const tabs = (Array.isArray(data.tabs) ? data.tabs : []).filter((t): t is WebTab => typeof t === 'object' && t !== null && (t as WebTab).kind === 'normal' && typeof (t as WebTab).id === 'string').slice(0, 60)
        .map((t) => Object.freeze({ ...t, loading: false, canGoBack: false, canGoForward: false, thumbnail: undefined }));
      const groups = (Array.isArray(data.groups) ? data.groups : []).filter((g): g is { id: string; name: string; kind: WebTabKind } => typeof g === 'object' && g !== null && typeof (g as { id?: unknown }).id === 'string' && (g as { kind?: unknown }).kind === 'normal');
      this.counter = Math.max(0, Number(data.counter) || 0);
      this.history = (Array.isArray(data.history) ? data.history : []).slice(0, 500) as typeof this.history;
      this.bookmarks = (Array.isArray(data.bookmarks) ? data.bookmarks : []).slice(0, 2000) as typeof this.bookmarks;
      this.closed = (Array.isArray(data.closed) ? data.closed : []).slice(0, 20) as typeof this.closed;
      const active = tabs.some((t) => t.id === data.active) ? (data.active as string) : (tabs[0]?.id ?? null);
      this.state = Object.freeze({ tabs, groups: groups.map((g) => Object.freeze(g)), activeTabId: active });
    } catch { /* a bad saved state is ignored */ }
  }
  private schedulePersist(): void {
    if (!this.storage || this.restoring || this.persistTimer) return;
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      try {
        this.storage?.setItem(KEY, JSON.stringify({
          tabs: this.state.tabs.filter((t) => t.kind === 'normal').map((t) => ({ ...t, thumbnail: undefined })),
          groups: this.state.groups.filter((g) => g.kind === 'normal'), active: this.state.activeTabId,
          history: this.history.slice(0, 500), bookmarks: this.bookmarks, closed: this.closed.slice(0, 20), counter: this.counter,
        }));
      } catch { /* storage full or unavailable: the browser keeps working */ }
    }, 400);
  }
  protected override set(next: Partial<{ tabs: readonly WebTab[]; groups: readonly WebGroup[]; activeTabId: string | null }>): void {
    super.set(next);
    this.schedulePersist();
  }

  // ---------- native bridge ----------
  /** One native command. Never throws and never waits forever: a rejected call, a thrown error or silence becomes { ok: false, message }. */
  private native(command: string, args: Record<string, unknown> = {}): Promise<EmbeddedReply> {
    const limit = this.options.commandTimeoutMs ?? DEFAULT_COMMAND_TIMEOUT_MS;
    return new Promise<EmbeddedReply>((resolve) => {
      let settled = false;
      const finish = (reply: EmbeddedReply) => { if (settled) return; settled = true; clearTimeout(timer); resolve(reply); };
      const failed = (error: unknown): EmbeddedReply => ({ ok: false, message: error instanceof Error ? error.message : String(error) });
      const timer = setTimeout(() => finish({ ok: false, message: 'The browser did not answer in time.' }), limit);
      try { Promise.resolve(this.plugin.embed({ command, args })).then((reply) => finish(reply ?? { ok: false, message: 'The browser sent no answer.' }), (error) => finish(failed(error))); }
      catch (error) { finish(failed(error)); }
    });
  }
  /**
   * Runs native jobs that create pages, map screen tabs to native pages or change which page is shown strictly one after
   * another. Without this, two jobs started together (a new tab's sync, a viewport change, the first search) could each
   * see "no native page yet" and create one, leaving a duplicate page and tabs mapped to the wrong page.
   */
  private exclusive<T>(job: () => Promise<T>): Promise<T> {
    this.pendingJobs += 1;
    const run = this.nativeChain.then(async () => { try { return await job(); } finally { this.pendingJobs -= 1; } });
    this.nativeChain = run.then(() => undefined, () => undefined);
    return run;
  }
  private async listen(): Promise<void> {
    try {
      await this.plugin.addListener('embedState', (data) => this.onNativeState(data));
      await this.plugin.addListener('embedPageFinished', (data) => this.onPageFinished(data as unknown as NativeRow));
      await this.plugin.addListener('embedDownload', (data) => this.onDownload(data));
    } catch { /* without events the screen still works from command results */ }
  }
  private nativeIndexOf(tabId: string): number { return this.nativeOrder.indexOf(tabId); }
  private activeNormal(): WebTab | undefined { const tab = this.active(); return tab && tab.kind === 'normal' ? tab : undefined; }

  private onNativeState(data: Record<string, unknown>): void {
    // A page is being created for a screen tab: its row may arrive before the reply that tells us its index.
    // Adopting it now would add a stray blank tab, so keep the newest state and replay it once the page is mapped.
    if (this.creating > 0) { this.deferredNativeState = data; return; }
    const rows = isRows(data.tabs) ? data.tabs : [];
    let tabs = [...this.state.tabs];
    // pages opened by a website (pop-ups, target=_blank) get their own screen tab
    for (let i = this.nativeOrder.length; i < rows.length; i++) {
      const blank = this.blank('normal');
      tabs = [...tabs, blank]; this.nativeOrder.push(blank.id);
    }
    let activeTabId = this.state.activeTabId;
    const nativeActive = Number(data.active);
    for (const row of rows) {
      const id = this.nativeOrder[row.index];
      if (!id) continue;
      tabs = tabs.map((t) => (t.id === id ? Object.freeze({
        ...t, url: row.url || t.url, title: row.title || (row.url ? titleOf(row.url) : t.title), loading: row.loading === true,
        canGoBack: row.canGoBack === true, canGoForward: row.canGoForward === true, desktopSite: row.desktop === true,
        secure: (row.url || t.url).startsWith('https://'), bookmarked: this.bookmarks.some((b) => b.url === (row.url || t.url)),
      }) : t));
    }
    const activeNative = this.nativeOrder[nativeActive];
    // While a screen-initiated switch or search is still being carried out, the native page shown is about to change:
    // following it now would flip the screen back to the previous tab.
    if (this.pendingJobs === 0 && activeNative && this.active() && this.nativeIndexOf(this.active()?.id ?? '') !== nativeActive && this.activeNormal() && rows.length > 0) activeTabId = activeNative;
    this.set({ tabs, activeTabId });
  }
  private onPageFinished(row: NativeRow): void {
    const id = this.nativeOrder[row.index];
    const tab = this.tab(id ?? null);
    if (!tab || !row.url || row.url === 'about:blank') return;
    if (this.lastHistoryUrl.get(tab.id) !== row.url) {
      this.lastHistoryUrl.set(tab.id, row.url);
      this.counter += 1;
      this.history = [{ id: `hist-${this.counter}`, title: row.title || titleOf(row.url), url: row.url, visitedAt: Date.now() }, ...this.history].slice(0, 500);
      this.schedulePersist();
    }
    this.scheduleThumbnail(tab.id);
  }
  private onDownload(data: Record<string, unknown>): void {
    this.counter += 1;
    this.downloads = [{ id: `dl-${this.counter}`, title: String(data.title ?? 'download'), url: String(data.url ?? ''), status: 'done' as const, progress: 1 }, ...this.downloads];
    this.set({});
  }
  private scheduleThumbnail(tabId: string): void {
    if (this.thumbTimer) clearTimeout(this.thumbTimer);
    this.thumbTimer = setTimeout(() => { this.thumbTimer = null; void this.captureThumbnail(tabId); }, this.options.thumbnailDelayMs ?? 900);
  }
  private async captureThumbnail(tabId: string): Promise<void> {
    if (this.state.activeTabId !== tabId) return;
    const reply = await this.native('thumbnail');
    if (reply.ok === true && typeof reply.dataUrl === 'string' && this.tab(tabId)) this.patch(tabId, { thumbnail: reply.dataUrl });
  }

  /**
   * Create the native page for a screen tab and remember which native index it got. Runs only inside exclusive().
   * State events that arrive while the page is being created are held and replayed after the mapping is set.
   */
  private async createNativePage(tab: WebTab, url: string): Promise<{ ok: true } | { ok: false; message: string }> {
    this.creating += 1;
    try {
      const created = await this.native('newTab', { url });
      if (created.ok !== true) return { ok: false, message: String(created.message ?? 'The page could not be opened.') };
      const index = Number(created.index);
      if (!Number.isInteger(index) || index < 0) return { ok: false, message: 'The browser did not say which page it opened.' };
      this.nativeOrder[index] = tab.id;
      return { ok: true };
    } finally {
      this.creating -= 1;
      if (this.creating === 0 && this.deferredNativeState) {
        const state = this.deferredNativeState;
        this.deferredNativeState = null;
        this.onNativeState(state);
      }
    }
  }

  /** Make the native page match the open tab: show its page, or hide the native layer. Runs only inside exclusive(). */
  private async syncNativeNow(): Promise<void> {
    const tab = this.activeNormal();
    if (tab && tab.url) {
      const index = this.nativeIndexOf(tab.id);
      if (index < 0) {
        const created = await this.createNativePage(tab, tab.url);
        if (!created.ok) return;
      } else {
        await this.native('switchTab', { index });
      }
      if (this.viewport) await this.native('rect', { ...this.viewport }); else await this.native('hide');
    } else {
      await this.native('hide');
    }
  }
  /** Queue one sync. Calls made while a sync is still waiting to start share it: it reads the newest state when it runs. */
  private syncNative(): Promise<void> {
    if (this.queuedSync) return this.queuedSync;
    const queued = this.exclusive(async () => { this.queuedSync = null; await this.syncNativeNow(); });
    this.queuedSync = queued;
    return queued;
  }
  /** Start a sync without waiting. Ordering is kept by the queue, so later native jobs (such as the first search) run after it. */
  private fireSync(): void { void this.syncNative().catch(() => undefined); }

  // ---------- tabs ----------
  override async newTab(kind: WebTabKind) { const result = await super.newTab(kind); this.fireSync(); return result; }
  override async switchTab(tabId: string) {
    const previous = this.state.activeTabId;
    if (previous && previous !== tabId && this.activeNormal()) await this.captureThumbnail(previous);
    const result = await super.switchTab(tabId); this.fireSync(); return result;
  }
  override async closeTab(tabId: string) {
    await this.exclusive(async () => {
      const index = this.nativeIndexOf(tabId);
      if (index >= 0) { await this.native('closeTab', { index }); this.nativeOrder.splice(index, 1); }
    });
    this.lastHistoryUrl.delete(tabId);
    const result = await super.closeTab(tabId); this.fireSync(); return result;
  }
  override async duplicateTab(tabId: string) { const result = await super.duplicateTab(tabId); this.fireSync(); return result; }
  override async reopenClosedTab(index: number) { const result = await super.reopenClosedTab(index); this.fireSync(); return result; }

  // ---------- address and navigation ----------
  override async search(text: string) {
    const first = this.active();
    if (!first || first.kind !== 'normal') return super.search(text);
    if (!toUrl(text)) return no('invalid', 'Type something to search or a web address.');
    // One ordered job: it reads the open tab when it RUNS (after any tab sync queued before it), so the page is
    // created once, mapped to the right tab, and the address is loaded in that same page.
    return this.exclusive(async (): Promise<WebResult> => {
      const tab = this.activeNormal();
      if (!tab) return no('not-available', 'The tab was closed before the page could open.');
      const url = toUrl(text);
      if (!url) return no('invalid', 'Type something to search or a web address.');
      const index = this.nativeIndexOf(tab.id);
      if (index < 0) {
        const created = await this.createNativePage(tab, url);
        if (!created.ok) return no('failed', created.message);
      } else {
        // The native browser navigates its OWN open page, so first make sure that page is this tab's page.
        const shown = await this.native('switchTab', { index });
        if (shown.ok !== true) return no('failed', String(shown.message ?? 'The page could not be opened.'));
        const reply = await this.native('navigate', { url });
        if (reply.ok !== true) return no('failed', String(reply.message ?? 'The page could not be opened.'));
      }
      this.patch(tab.id, { url, title: titleOf(url), loading: true, secure: url.startsWith('https://'), bookmarked: this.bookmarks.some((b) => b.url === url) });
      if (this.viewport) await this.native('rect', { ...this.viewport });
      return ok(null);
    });
  }
  private async simple(command: string, args: Record<string, unknown> = {}): Promise<WebResult> {
    const reply = await this.native(command, args);
    return reply.ok === true ? ok(null) : no('failed', String(reply.message ?? 'That did not work.'));
  }
  override async goBack() { return this.activeNormal() ? this.simple('back') : super.goBack(); }
  override async goForward() { return this.activeNormal() ? this.simple('forward') : super.goForward(); }
  override async reload() { const blocked = this.needNormalPage(); if (blocked) return blocked; return this.simple('reload'); }
  override async stop() { return this.activeNormal() ? this.simple('stop') : super.stop(); }

  // ---------- page tools ----------
  override async findInPage(query: string, forward: boolean) {
    const blocked = this.needNormalPage(); if (blocked) return blocked;
    const reply = await this.native('find', { query, forward });
    return reply.ok === true ? ok({ matches: Number(reply.matches ?? 0) }) : no('failed', String(reply.message ?? 'Find did not work.'));
  }
  override clearFind(): void { void this.native('clearFind'); }
  override async toggleDesktopSite() {
    const blocked = this.needNormalPage(); if (blocked) return blocked;
    const tab = this.active() as WebTab; const enabled = !tab.desktopSite;
    const reply = await this.native('desktop', { enabled });
    if (reply.ok !== true) return no('failed', String(reply.message ?? 'Desktop site did not work.'));
    this.patch(tab.id, { desktopSite: enabled }); return ok({ enabled });
  }
  override async toggleReaderMode() {
    const blocked = this.needNormalPage(); if (blocked) return blocked;
    const tab = this.active() as WebTab;
    if (tab.readerMode) { const r = await this.simple('reload'); if (r.ok) this.patch(tab.id, { readerMode: false }); return r.ok ? ok({ enabled: false }) : r; }
    const reply = await this.native('tool', { name: 'readerMode' });
    if (reply.ok !== true) return no('failed', String(reply.message ?? 'This page has no readable text.'));
    this.patch(tab.id, { readerMode: true }); return ok({ enabled: true });
  }
  override async translatePage(languageCode: string) {
    const blocked = this.needNormalPage(); if (blocked) return blocked;
    if (!/^[a-z]{2,3}(-[A-Za-z]{2,4})?$/.test(languageCode)) return no('invalid', 'Give a language code such as en, fr or pt-BR.');
    const tab = this.active() as WebTab;
    return this.search(`https://translate.google.com/translate?sl=auto&tl=${languageCode}&u=${encodeURIComponent(tab.url)}`);
  }
  override async downloadPage() { const blocked = this.needNormalPage(); if (blocked) return blocked; return this.simple('downloadPage'); }
  override async share(action: WebShareAction) {
    const blocked = this.needNormalPage(); if (blocked) return blocked;
    const tab = this.active() as WebTab;
    if (action === 'pdf') return this.simple('pdf');
    if (action === 'link') return this.simple('copyText', { text: tab.url });
    if (action === 'page') return this.simple('shareText', { text: tab.url });
    const page = await this.native('tool', { name: 'text' });
    if (page.ok !== true || typeof page.text !== 'string' || page.text.length === 0) return no('failed', 'This page has no text to use.');
    return this.simple(action === 'copyText' ? 'copyText' : 'shareText', { text: page.text.slice(0, 100000) });
  }
  override async clearBrowsingData(what: readonly WebClearable[]) {
    if (what.includes('history')) { this.history = []; this.lastHistoryUrl.clear(); this.schedulePersist(); }
    const native = what.filter((w) => w !== 'history');
    if (native.length > 0) { const reply = await this.native('clearData', { what: native }); if (reply.ok !== true) return no('failed', String(reply.message ?? 'Could not clear the data.')); }
    this.set({}); return ok(null);
  }

  // ---------- viewport and touch ----------
  override setViewportRect(rect: WebViewportRect | null): void {
    super.setViewportRect(rect);
    if (rect) this.startGuard(); else this.stopGuard();
    this.fireSync();
  }
  private startGuard(): void {
    if (this.guardCleanup || this.options.guard === false || typeof document === 'undefined') return;
    let frame: number | null = null;
    const evaluate = () => {
      frame = null;
      const rect = this.viewport;
      if (!rect) return;
      let blocked = false;
      for (let r = 0; r < 4 && !blocked; r++) {
        for (let c = 0; c < 4; c++) {
          const x = rect.x + ((c + 0.5) / 4) * rect.width; const y = rect.y + ((r + 0.5) / 4) * rect.height;
          const top = document.elementsFromPoint(x, y)[0];
          if (top && !top.closest('[data-web-viewport="true"]')) { blocked = true; break; }
        }
      }
      const interactive = !blocked;
      if (interactive !== this.lastInteractive) { this.lastInteractive = interactive; void this.native('interactive', { interactive }); }
    };
    const schedule = () => { if (frame === null) frame = requestAnimationFrame(evaluate); };
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
    document.addEventListener('transitionend', schedule, true);
    document.addEventListener('animationend', schedule, true);
    window.addEventListener('resize', schedule);
    schedule();
    this.guardCleanup = () => {
      observer.disconnect();
      document.removeEventListener('transitionend', schedule, true);
      document.removeEventListener('animationend', schedule, true);
      window.removeEventListener('resize', schedule);
      if (frame !== null) cancelAnimationFrame(frame);
      this.lastInteractive = null;
    };
  }
  private stopGuard(): void { if (this.guardCleanup) { this.guardCleanup(); this.guardCleanup = null; } }
}
