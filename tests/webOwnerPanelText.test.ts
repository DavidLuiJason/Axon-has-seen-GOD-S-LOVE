import test from 'node:test';
import assert from 'node:assert/strict';
import { allowedButtons, riskLabel, statusLine } from '../src/components/web/webOwnerPanelText.ts';
import { getWebOwnerPanelSnapshot, setWebOwnerPanelState } from '../src/components/web/webOwnerPanelStore.ts';

test('sign-in and payment never offer allow', () => {
  assert.deepEqual(allowedButtons('sign-in'), ['take-over', 'deny']);
  assert.deepEqual(allowedButtons('payment'), ['take-over', 'deny']);
});

test('submit offers allow and deny', () => {
  assert.deepEqual(allowedButtons('submit'), ['allow', 'deny']);
});

test('idle status says AXON is not browsing', () => {
  assert.equal(statusLine(null, 0), 'AXON is not browsing');
});

test('helpers expose only fixed safe labels and button names', () => {
  const output = [
    statusLine(null, 0), riskLabel('submit'), riskLabel('sign-in'),
    riskLabel('payment'), ...allowedButtons('submit'), ...allowedButtons('sign-in'),
  ].join(' ');
  assert.doesNotMatch(output, /password|typed value|credential|secret/i);
});

test('store starts idle and its setter updates the snapshot', () => {
  const initial = getWebOwnerPanelSnapshot();
  assert.equal(initial.session, null);
  assert.deepEqual(initial.pending, []);
  assert.equal(initial.budgetExhausted, false);
  setWebOwnerPanelState({ budgetExhausted: true });
  assert.equal(getWebOwnerPanelSnapshot().budgetExhausted, true);
  setWebOwnerPanelState({ session: null, pending: [], budgetExhausted: false });
});
