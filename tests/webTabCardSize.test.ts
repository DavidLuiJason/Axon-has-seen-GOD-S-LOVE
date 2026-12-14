/**
 * Every tab card in the switcher is the same size (the taller, picture size), including a new tab with no picture yet.
 * Static source check: the picture frame must always be drawn (a placeholder when there is no picture), never only
 * when a picture exists, and the card must fill its grid cell.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const card = readFileSync(new URL('../src/components/web/WebTabCard.tsx', import.meta.url), 'utf8');

test('the picture frame is always drawn, with a placeholder when the tab has no picture', () => {
  assert.doesNotMatch(card, /\{tab\.thumbnail && \(\s*<div className="mb-2 h-20/, 'the frame must not depend on a picture existing');
  const frame = card.indexOf('mb-2 h-20 rounded-lg');
  assert.ok(frame > 0, 'the fixed-height frame exists');
  const after = card.slice(frame, frame + 700);
  assert.match(after, /tab\.thumbnail \?/, 'picture when there is one');
  assert.match(after, /<Globe /, 'placeholder when there is not');
});

test('the card fills its grid cell so neighbours in a row are equally tall', () => {
  assert.match(card, /className=\{`relative h-full /);
  assert.match(card, /className=\{`w-full h-full text-left rounded-2xl/);
});
