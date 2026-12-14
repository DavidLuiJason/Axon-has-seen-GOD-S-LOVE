/**
 * Mode separation: Chat, Web and Apps each have their own unfinished text.
 * AppModel mirrors App.tsx exactly: one ComposerDrafts value, the Composer is shown drafts[mode], typing writes
 * drafts[mode] only, a new Chat clears the Chat draft only, a successful Web search clears the Web draft only.
 * The last test reads App.tsx and Composer.tsx as text to make sure the wiring stays this way.
 * The rendered app was also driven in a headless browser (see TEST_REPORT.md).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  EMPTY_COMPOSER_DRAFTS,
  clearDraft,
  clearDraftIfEquals,
  getDraft,
  setDraft,
  type ComposerDrafts,
} from '../src/state/composerDrafts.ts';
import type { AxonMode } from '../src/types/index.ts';

class AppModel {
  drafts: ComposerDrafts = EMPTY_COMPOSER_DRAFTS;
  mode: AxonMode = 'chat';
  /** What the text box shows. */
  get shown() { return getDraft(this.drafts, this.mode); }
  type(text: string) { this.drafts = setDraft(this.drafts, this.mode, text); }
  switchTo(mode: AxonMode) { this.mode = mode; }
  newChat() { this.drafts = clearDraft(this.drafts, 'chat'); }
  webSearchSucceeded(query: string) { this.drafts = clearDraftIfEquals(this.drafts, 'web', query); }
}

test('1. the Chat draft is independent of the Web draft', () => {
  const app = new AppModel();
  app.type('chat words');
  app.switchTo('web');
  assert.equal(app.shown, '', 'Chat text does not appear in Web');
  app.type('web words');
  app.switchTo('chat');
  assert.equal(app.shown, 'chat words', 'Web text does not appear in Chat');
});

test('2. the Web draft is independent of the Apps draft', () => {
  const app = new AppModel();
  app.switchTo('web'); app.type('web words');
  app.switchTo('apps');
  assert.equal(app.shown, '', 'Apps does not inherit Web text');
  app.type('apps words');
  app.switchTo('web');
  assert.equal(app.shown, 'web words');
});

test('3. the Apps draft is independent of the Chat draft', () => {
  const app = new AppModel();
  app.switchTo('apps'); app.type('apps words');
  app.switchTo('chat');
  assert.equal(app.shown, '', 'Chat does not inherit Apps text');
  app.type('chat words');
  app.switchTo('apps');
  assert.equal(app.shown, 'apps words');
});

test('4. switching modes restores each mode\'s own unfinished draft, in any order', () => {
  const app = new AppModel();
  app.type('c'); app.switchTo('web'); app.type('w'); app.switchTo('apps'); app.type('a');
  for (const [mode, text] of [['chat', 'c'], ['web', 'w'], ['apps', 'a'], ['web', 'w'], ['chat', 'c'], ['apps', 'a']] as const) {
    app.switchTo(mode);
    assert.equal(app.shown, text, `${mode} shows its own draft`);
  }
  assert.deepEqual(app.drafts, { chat: 'c', web: 'w', apps: 'a' }, 'switching never changed any draft');
});

test('5. a successful Web search clears only the Web draft', () => {
  const app = new AppModel();
  app.type('chat words'); app.switchTo('apps'); app.type('apps words'); app.switchTo('web'); app.type('google');
  app.webSearchSucceeded('google');
  assert.deepEqual(app.drafts, { chat: 'chat words', web: '', apps: 'apps words' });
});

test('5b. a successful search does not clear Web text that was typed after the search started', () => {
  const app = new AppModel();
  app.switchTo('web'); app.type('google');
  app.type('google maps');
  app.webSearchSucceeded('google');
  assert.equal(app.drafts.web, 'google maps');
});

test('5c. the typed text is cleared even when the keyboard left a space after the word ("Tiktok " vs the searched "Tiktok")', () => {
  const app = new AppModel();
  app.switchTo('web'); app.type('Tiktok ');
  app.webSearchSucceeded('Tiktok'); // the search itself uses the trimmed text
  assert.equal(app.drafts.web, '');
  app.type('  Tiktok'); app.webSearchSucceeded('Tiktok');
  assert.equal(app.drafts.web, '');
  app.type('Tiktok videos'); app.webSearchSucceeded('Tiktok');
  assert.equal(app.drafts.web, 'Tiktok videos', 'different text is still kept');
});

test('6. a failed Web search preserves the Web draft (nothing is cleared)', () => {
  const app = new AppModel();
  app.type('chat words'); app.switchTo('web'); app.type('google');
  // failure: App is simply not told to clear anything
  assert.deepEqual(app.drafts, { chat: 'chat words', web: 'google', apps: '' });
  app.switchTo('chat'); app.switchTo('web');
  assert.equal(app.shown, 'google', 'still there to edit or retry');
});

test('7. starting a new Chat clears the Chat draft only', () => {
  const app = new AppModel();
  app.type('chat words'); app.switchTo('web'); app.type('web words'); app.switchTo('apps'); app.type('apps words');
  app.newChat();
  assert.deepEqual(app.drafts, { chat: '', web: 'web words', apps: 'apps words' });
});

test('draft helpers return the same object when nothing changes and never edit the old value', () => {
  const start = setDraft(EMPTY_COMPOSER_DRAFTS, 'chat', 'x');
  assert.equal(setDraft(start, 'chat', 'x'), start);
  assert.equal(clearDraft(EMPTY_COMPOSER_DRAFTS, 'web'), EMPTY_COMPOSER_DRAFTS);
  assert.equal(clearDraftIfEquals(start, 'chat', 'other'), start);
  const next = setDraft(start, 'web', 'y');
  assert.deepEqual(start, { chat: 'x', web: '', apps: '' });
  assert.deepEqual(next, { chat: 'x', web: 'y', apps: '' });
  assert.deepEqual(EMPTY_COMPOSER_DRAFTS, { chat: '', web: '', apps: '' });
  assert.throws(() => { (EMPTY_COMPOSER_DRAFTS as { chat: string }).chat = 'z'; }, TypeError, 'the empty value is frozen');
});

test('wiring guard: App.tsx gives the Composer the open mode\'s draft and a Chat-only sending flag', () => {
  const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  const composer = readFileSync(new URL('../src/components/Composer.tsx', import.meta.url), 'utf8');
  assert.match(app, /input=\{drafts\[mode\]\}/, 'the Composer shows drafts[mode]');
  assert.match(app, /setInput=\{\(text\) => setComposerDraft\(mode, text\)\}/, 'typing writes drafts[mode] only');
  assert.match(app, /disabled=\{isSending\}/, 'the Composer "disabled" input is the Chat sending flag, nothing else');
  assert.doesNotMatch(app, /disabled=\{[^}]*mode\s*!==\s*'chat'[^}]*\}/, 'disabled must never depend on the mode (that blocked Web search)');
  assert.doesNotMatch(app, /useState\(''\)[^;]*composerInput|composerInput/, 'the single shared draft is gone');
  assert.match(app, /clearComposerDraft\('chat'\)/, 'new chat clears the Chat draft');
  assert.doesNotMatch(app, /clearComposerDraft\('(web|apps)'\)/, 'new chat never clears the Web or Apps draft');
  assert.match(composer, /clearDraft\('web', query\)/, 'a successful Web search clears the Web draft only');
  assert.match(composer, /handleSubmit\(\);\s*\n\s*\}\s*\n\s*\}\}/, 'Enter goes through handleSubmit');
  assert.doesNotMatch(composer, /if \(!canSend \|\| disabled\) return;/, 'the old guard that blocked Web is gone');
});
