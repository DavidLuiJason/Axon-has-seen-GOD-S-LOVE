/**
 * Where the phone may draw the web page: only in the free band between the fixed top bar and the fixed composer.
 * (Before: the whole screen was used, so the page sat under the controls and the touch guard refused to let it be touched.)
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { computeWebViewportRect } from '../src/components/web/webViewportRect.ts';

const screen = { left: 0, top: 0, width: 400, height: 900 };

test('the page area stops below the top bar and above the composer', () => {
  assert.deepEqual(computeWebViewportRect(screen, 64, 740), { x: 0, y: 64, width: 400, height: 676 });
});

test('with no bars the whole box is used', () => {
  assert.deepEqual(computeWebViewportRect(screen, null, null), { x: 0, y: 0, width: 400, height: 900 });
});

test('a box that already starts below the top bar, or ends above the composer, is not cut again', () => {
  const padded = { left: 0, top: 64, width: 400, height: 600 }; // ends at 664
  assert.deepEqual(computeWebViewportRect(padded, 64, 740), { x: 0, y: 64, width: 400, height: 600 });
});

test('a taller composer (long text, notice) leaves less room, a shorter one more', () => {
  assert.equal(computeWebViewportRect(screen, 64, 600)?.height, 536);
  assert.equal(computeWebViewportRect(screen, 64, 800)?.height, 736);
});

test('fractional edges are rounded to whole pixels', () => {
  assert.deepEqual(computeWebViewportRect({ left: 0.4, top: 0, width: 399.6, height: 900 }, 63.6, 739.4), { x: 0, y: 64, width: 400, height: 676 });
});

test('no usable area gives null (the page is hidden instead of drawn at zero size)', () => {
  assert.equal(computeWebViewportRect(screen, 500, 400), null);
  assert.equal(computeWebViewportRect({ ...screen, width: 0 }, 64, 740), null);
  assert.equal(computeWebViewportRect({ ...screen, height: 0 }, null, null), null);
});
