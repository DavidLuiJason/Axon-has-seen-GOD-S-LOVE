/**
 * Composer submission: Web search vs Chat send (pure logic the Composer component calls).
 * Composer.tsx routes every submit (search button AND Enter key) through submitFromComposer(), and starts Web searches
 * through WebSearchSubmitter. These tests drive those same functions. They do not render the React component:
 * the rendered button/Enter behaviour was checked separately in a headless browser (see TEST_REPORT.md).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canComposerSend,
  composerSubmitRoute,
  isComposerSendDisabled,
  isComposerTextDisabled,
  submitFromComposer,
  type ComposerSubmitState,
} from '../src/components/composerSubmit.ts';
import { WebSearchSubmitter, runWebSearch, type WebSearchService } from '../src/web/ui/webSearchSubmit.ts';
import { EMPTY_COMPOSER_DRAFTS, clearDraftIfEquals, setDraft } from '../src/state/composerDrafts.ts';

const base: ComposerSubmitState = { mode: 'web', hasText: true, hasAttachments: false, chatSendBlocked: false, webSearchBusy: false };

type Deferred = { promise: Promise<void>; release: () => void };
const deferred = (): Deferred => { let release = () => {}; const promise = new Promise<void>((r) => { release = r; }); return { promise, release }; };
const tick = () => new Promise<void>((r) => setTimeout(r, 0));

function fakeService(options: { activeTabId?: string | null; searchResult?: any; searchGate?: Deferred; searchThrows?: unknown; newTabResult?: any } = {}) {
  const log: string[] = [];
  let activeTabId: string | null = options.activeTabId === undefined ? 't1' : options.activeTabId;
  const service: WebSearchService = {
    getState: () => ({ tabs: [], groups: [], activeTabId }),
    newTab: async () => {
      log.push('newTab');
      const result = options.newTabResult ?? { ok: true, value: { tabId: 't-new' } };
      if (result.ok) activeTabId = 't-new';
      return result;
    },
    search: async (text: string) => {
      log.push(`search:${text}`);
      if (options.searchGate) await options.searchGate.promise;
      if (options.searchThrows !== undefined) throw options.searchThrows;
      return options.searchResult ?? { ok: true, value: null };
    },
  };
  return { service, log };
}

/** The Composer's wiring in miniature: same functions, same hooks, a draft store, a notice, a Chat handler. */
function composerModel(service: WebSearchService, initial: Partial<ComposerSubmitState> = {}) {
  const submitter = new WebSearchSubmitter();
  const model = {
    drafts: setDraft(EMPTY_COMPOSER_DRAFTS, 'web', 'google'),
    notice: null as string | null,
    searching: false,
    chatSent: [] as string[],
    state: { ...base, ...initial } as ComposerSubmitState,
    pending: [] as Promise<unknown>[],
    submit() {
      const ran = submitFromComposer({ ...model.state, hasText: model.drafts.web.trim().length > 0, webSearchBusy: model.searching }, {
        onChat: () => model.chatSent.push('chat'),
        onWeb: () => {
          const query = model.drafts.web;
          model.pending.push(submitter.submit(query, service, {
            onBusyChange: (busy) => { model.searching = busy; },
            onSuccess: (q) => { model.drafts = clearDraftIfEquals(model.drafts, 'web', q); },
            onError: (message) => { model.notice = message; },
          }));
        },
      });
      return ran;
    },
    async settle() { await Promise.all(model.pending); },
  };
  return model;
}

test('1. a non-empty Web query is submitted by the search button', async () => {
  const { service, log } = fakeService();
  const model = composerModel(service);
  assert.equal(isComposerSendDisabled(model.state), false, 'the button is enabled');
  assert.equal(model.submit(), 'web');
  await model.settle();
  assert.deepEqual(log, ['search:google']);
});

test('2. a non-empty Web query is submitted by Enter (same guarded path as the button)', async () => {
  const { service, log } = fakeService();
  const model = composerModel(service, { chatSendBlocked: true });
  assert.equal(model.submit(), 'web');
  await model.settle();
  assert.deepEqual(log, ['search:google']);
});

test('3. Web submission is not blocked by the Chat sending-disabled state', () => {
  const sending = { ...base, mode: 'web' as const, chatSendBlocked: true };
  assert.equal(composerSubmitRoute(sending), 'web');
  assert.equal(isComposerSendDisabled(sending), false);
  assert.equal(isComposerTextDisabled(sending), false, 'the Web text box is not locked by a Chat send');
});

test('4. a Web search cannot be submitted twice at once (not even in the same tick)', async () => {
  const gate = deferred();
  const { service, log } = fakeService({ searchGate: gate });
  const model = composerModel(service);
  const first = model.submit();
  const second = model.submit();        // a second tap before anything has re-rendered
  assert.equal(first, 'web');
  assert.equal(second, 'blocked', 'the button is disabled as soon as the search starts');

  // the submitter itself also refuses a second search while one is running, with no await in between
  const submitter = new WebSearchSubmitter();
  const running = submitter.submit('x', service);
  assert.equal(submitter.isBusy, true);
  assert.deepEqual(await submitter.submit('y', service), { status: 'ignored', reason: 'busy' });

  gate.release();
  await running; await model.settle();
  assert.equal(log.filter((l) => l === 'search:google').length, 1);
  assert.equal(log.filter((l) => l === 'search:y').length, 0, 'the refused search never reached the engine');
  assert.equal(submitter.isBusy, false);
});

test('5. the Web loading state ends after success', async () => {
  const { service } = fakeService();
  const model = composerModel(service);
  const busy: boolean[] = [];
  const submitter = new WebSearchSubmitter();
  await submitter.submit('abc', service, { onBusyChange: (b) => busy.push(b) });
  assert.deepEqual(busy, [true, false]);
  assert.equal(submitter.isBusy, false);
  model.submit(); assert.equal(model.searching, true);
  await model.settle();
  assert.equal(model.searching, false);
  assert.equal(isComposerSendDisabled({ ...model.state, webSearchBusy: model.searching }), false);
});

test('6. the Web loading state ends after failure (failed result, rejected promise, thrown value)', async () => {
  const variants = [
    fakeService({ searchResult: { ok: false, reason: 'failed', message: 'The page could not be opened.' } }),
    fakeService({ searchThrows: new Error('native plugin exploded') }),
    fakeService({ searchThrows: 'rejected without an Error' }),
    fakeService({ newTabResult: { ok: false, reason: 'failed', message: 'Too many tabs are open.' }, activeTabId: null }),
  ];
  for (const { service } of variants) {
    const model = composerModel(service);
    model.submit();
    assert.equal(model.searching, true);
    await model.settle();
    assert.equal(model.searching, false, 'the button is usable again');
    assert.equal(isComposerSendDisabled({ ...model.state, webSearchBusy: model.searching }), false);
  }
});

test('7. a successful search clears only the Web draft', async () => {
  const { service } = fakeService();
  const model = composerModel(service);
  model.drafts = setDraft(setDraft(model.drafts, 'chat', 'chat words'), 'apps', 'apps words');
  model.submit(); await model.settle();
  assert.deepEqual(model.drafts, { chat: 'chat words', web: '', apps: 'apps words' });
});

test('7a. a trailing space left by the keyboard does not stop the Web draft being cleared', async () => {
  const { service, log } = fakeService();
  const model = composerModel(service);
  model.drafts = setDraft(model.drafts, 'web', 'Tiktok ');
  model.submit(); await model.settle();
  assert.deepEqual(log, ['search:Tiktok']);
  assert.equal(model.drafts.web, '');
});

test('7b. text typed while the page was opening is kept (only the searched text is cleared)', async () => {
  const gate = deferred();
  const { service } = fakeService({ searchGate: gate });
  const model = composerModel(service);
  model.submit();
  model.drafts = setDraft(model.drafts, 'web', 'google maps'); // the person kept typing
  gate.release(); await model.settle();
  assert.equal(model.drafts.web, 'google maps');
});

test('8. a failed search keeps the Web draft and shows an error', async () => {
  const { service } = fakeService({ searchResult: { ok: false, reason: 'failed', message: 'The page could not be opened.' } });
  const model = composerModel(service);
  model.submit(); await model.settle();
  assert.equal(model.drafts.web, 'google');
  assert.equal(model.notice, 'The page could not be opened.');
  const thrown = composerModel(fakeService({ searchThrows: new Error('boom') }).service);
  thrown.submit(); await thrown.settle();
  assert.equal(thrown.drafts.web, 'google');
  assert.equal(thrown.notice, 'The search could not be opened: boom');
});

test('9. Chat submission stays blocked while Chat is sending, and works when it is not', () => {
  const chat = { ...base, mode: 'chat' as const };
  assert.equal(composerSubmitRoute({ ...chat, chatSendBlocked: true }), 'blocked');
  assert.equal(isComposerSendDisabled({ ...chat, chatSendBlocked: true }), true);
  assert.equal(isComposerTextDisabled({ ...chat, chatSendBlocked: true }), true);
  assert.equal(composerSubmitRoute({ ...chat, chatSendBlocked: false }), 'chat');
  assert.equal(composerSubmitRoute({ ...chat, hasText: false, hasAttachments: true }), 'chat', 'attachments alone can still be sent');
  assert.equal(composerSubmitRoute({ ...chat, hasText: false }), 'blocked', 'nothing to send');
  // a Web search that is running never blocks Chat
  assert.equal(composerSubmitRoute({ ...chat, webSearchBusy: true }), 'chat');
});

test('10. the Web search path never calls the Chat send handler, and Chat never starts a Web search', async () => {
  const { service, log } = fakeService();
  const calls: string[] = [];
  const handlers = { onChat: () => calls.push('chat'), onWeb: () => calls.push('web') };
  assert.equal(submitFromComposer({ ...base, mode: 'web', chatSendBlocked: true }, handlers), 'web');
  assert.equal(submitFromComposer({ ...base, mode: 'web', chatSendBlocked: false }, handlers), 'web');
  assert.deepEqual(calls, ['web', 'web']);
  calls.length = 0;
  assert.equal(submitFromComposer({ ...base, mode: 'chat' }, handlers), 'chat');
  assert.deepEqual(calls, ['chat']);
  const model = composerModel(service); model.submit(); await model.settle();
  assert.deepEqual(model.chatSent, []);
  assert.deepEqual(log, ['search:google']);
});

test('Apps never submits and keeps its text box locked', () => {
  const apps = { ...base, mode: 'apps' as const };
  assert.equal(canComposerSend(apps), false);
  assert.equal(composerSubmitRoute(apps), 'blocked');
  assert.equal(isComposerSendDisabled(apps), false, 'the round button stays the voice button, as before');
  assert.equal(isComposerTextDisabled(apps), true);
});

test('runWebSearch trims the query, opens a normal tab only when none is open, and refuses an empty query', async () => {
  const noTab = fakeService({ activeTabId: null });
  assert.deepEqual(await runWebSearch(noTab.service, '  google  '), { ok: true });
  assert.deepEqual(noTab.log, ['newTab', 'search:google']);
  const hasTab = fakeService();
  await runWebSearch(hasTab.service, 'x');
  assert.deepEqual(hasTab.log, ['search:x'], 'no second tab is opened');
  const empty = await runWebSearch(hasTab.service, '   ');
  assert.ok(!empty.ok && /Type something/.test(empty.message));
  assert.equal(hasTab.log.length, 1);
  await tick();
});
