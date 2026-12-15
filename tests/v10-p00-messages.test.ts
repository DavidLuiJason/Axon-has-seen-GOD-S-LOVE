import {
  HANDOVER_ROWS, PARTICIPANTS, candidatesFor, createSettings, senderAllowed, validateBrainMessage, validatePayload, type HandoverRow,
} from '../src/brain/v10/p00/index.ts';
import { FakeBus, FakeCapabilityAdapter, FakeClock, FakeTrace, RecordingParticipant, sampleMessage, samplePayload } from '../src/brain/v10/p00/fakes.ts';

let checks = 0;
function assert(value: unknown, label: string): asserts value { checks += 1; if (!value) throw new Error(`FAIL: ${label}`); }
const reasonOf = (raw: unknown): string => { const v = validateBrainMessage(raw); return v.ok ? 'OK' : v.reason; };
const rowOf = (id: string): HandoverRow => HANDOVER_ROWS.find((r) => r.id === id) as HandoverRow;

function freshBus() {
  const clock = new FakeClock(); const trace = new FakeTrace(); const bus = new FakeBus(clock, trace);
  const sinks = new Map<string, RecordingParticipant>();
  for (const p of PARTICIPANTS) { const s = new RecordingParticipant(); sinks.set(p.id, s); bus.register(p.id, s); }
  return { clock, trace, bus, sinks };
}

function main(): void {
  // ======== every row, every message variant: the generic obligations G1, G2, G5 and kind/recipient checks ========
  for (const row of HANDOVER_ROWS) {
    for (const variant of row.messages) {
      const tag = `${row.id}/${variant.messageType}`;
      const good = sampleMessage(row.id, { messageType: variant.messageType });
      const v = validateBrainMessage(good);
      assert(v.ok && v.row.id === row.id, `${tag} valid message accepted`);
      // G1 malformed payload: drop the first required field
      const req = row.fields.find((f) => !f.optional && f.literal === undefined && !f.anyOf && !f.requiredWhen);
      if (req) {
        const payload = { ...(good.payload as Record<string, unknown>) }; delete payload[req.name];
        assert(reasonOf({ ...good, payload }) === 'MALFORMED_PAYLOAD', `${tag} G1 missing ${req.name} rejected`);
      }
      assert(reasonOf({ ...good, payload: 'text' }) === 'MALFORMED_PAYLOAD', `${tag} G1 non-object payload rejected`);
      // G2 unauthorized sender (a registered participant that the row does not list), or unregistered for wildcard rows
      const wildcard = row.senders.includes('ANY_REGISTERED_PARTICIPANT');
      const sameType = candidatesFor(variant.messageType); // the same type can belong to two rows (memory.retrieve: H-04 and H-06)
      const stranger = wildcard ? 'NOT_A_PARTICIPANT' : (PARTICIPANTS.find((p) => !sameType.some((c) => senderAllowed(c.row, p.id)) && p.id !== 'CORTEX_WILL' && p.kind !== 'HUMAN_ACTOR') as { id: string }).id;
      assert(reasonOf({ ...good, sender: stranger }) === (wildcard ? 'UNKNOWN_SENDER' : 'UNAUTHORIZED_SENDER'), `${tag} G2 sender ${stranger} rejected`);
      // G5 wrong schema version
      assert(reasonOf({ ...good, schemaVersion: row.schemaVersion + 1 }) === 'WRONG_SCHEMA_VERSION', `${tag} G5 wrong schema version rejected`);
      assert(reasonOf({ ...good, kind: variant.kind === 'COMMAND' ? 'EVENT' : 'COMMAND' }) === 'WRONG_KIND', `${tag} wrong kind rejected`);
      const badRecipient = PARTICIPANTS.find((p) => !variant.recipients.includes(p.id)) as { id: string };
      assert(reasonOf({ ...good, recipient: badRecipient.id }) === 'RECIPIENT_NOT_ALLOWED', `${tag} recipient outside the row rejected`);
    }
  }

  // ======== envelope rules ========
  const g = (over: Record<string, unknown> = {}) => sampleMessage('H-12', { overrides: over });
  assert(reasonOf(null) === 'NOT_AN_OBJECT' && reasonOf([]) === 'NOT_AN_OBJECT', 'E01 non-objects rejected');
  assert(reasonOf(g({ messageType: 'council.nonsense' })) === 'UNKNOWN_MESSAGE_TYPE', 'E02 unknown message type quarantined');
  assert(reasonOf(g({ sender: 'KNOWLEDGE' })) === 'UNKNOWN_SENDER', 'E03 a historical alias is not accepted as a sender');
  assert(reasonOf(g({ recipient: 'GHOST' })) === 'UNKNOWN_RECIPIENT', 'E04 unknown recipient');
  assert(reasonOf(g({ messageId: '' })) === 'MISSING_ENVELOPE_FIELD', 'E05 messageId required');
  assert(reasonOf(g({ correlationId: undefined })) === 'MISSING_CORRELATION', 'E06 correlationId required');
  assert(reasonOf(g({ createdAt: { monoMs: 1 } })) === 'MISSING_ENVELOPE_FIELD', 'E07 createdAt needs boot identity');
  assert(reasonOf(g({ taskId: undefined })) === 'MISSING_TASK_ID', 'E08 H-12 needs a taskId');
  assert(reasonOf(sampleMessage('H-01', {})) === 'OK', 'E09 H-01 arrives before any task exists');
  assert(reasonOf(g({ deadline: undefined })) === 'MISSING_DEADLINE' && reasonOf(g({ deadline: { monoDeadlineMs: 5 } })) === 'MISSING_DEADLINE', 'E10 command needs a monotonic deadline with boot identity');
  assert(reasonOf(sampleMessage('H-25', {})) === 'OK', 'E11 an event needs no reply deadline');
  assert(reasonOf(g({ evidenceClass: 'SOMETHING' })) === 'INVALID_EVIDENCE_CLASS', 'E12 unknown evidence class rejected');
  const defaulted = validateBrainMessage(g({ evidenceClass: undefined }));
  assert(defaulted.ok && defaulted.message.evidenceClass === 'UNCLASSIFIED' && defaulted.evidenceClassDefaulted, 'E13 a missing evidence class becomes UNCLASSIFIED, never TEST_HARNESS or PRODUCTION');
  const eff = (over: Record<string, unknown>) => sampleMessage('H-21', { overrides: over });
  assert(reasonOf(eff({ operationId: undefined })) === 'MISSING_OPERATION_ID' && reasonOf(eff({ idempotencyKey: undefined })) === 'MISSING_IDEMPOTENCY_KEY', 'E14 an effect needs operationId and idempotencyKey');
  assert(reasonOf(eff({ effectClass: undefined })) === 'INVALID_EFFECT_CLASS' && reasonOf(eff({ effectClass: 'HARMLESS' })) === 'INVALID_EFFECT_CLASS', 'E15 a missing or unknown effect never means harmless');
  assert(reasonOf(sampleMessage('H-02', { overrides: { idempotencyKey: undefined } })) === 'MISSING_IDEMPOTENCY_KEY', 'E15b command rows with COMMAND idempotency require a key');
  assert(reasonOf(eff({ effectClass: 'PAYMENT_OR_DESTRUCTIVE' })) === 'OK', 'E16 a real effect class passes');
  assert(reasonOf(sampleMessage('H-38', { overrides: { via: undefined } })) === 'VIA_REQUIRED', 'E17 CORTEX_WILL speaks only through the CORTEX port');
  assert(reasonOf(sampleMessage('H-38', {})) === 'OK', 'E18 CORTEX_WILL through the CORTEX port is accepted');
  assert(reasonOf(sampleMessage('H-36', { sender: 'LEARNING' })) === 'OK', 'E19 wildcard rows accept a registered participant');
  assert(reasonOf(sampleMessage('H-36', { sender: 'OWNER' })) === 'UNAUTHORIZED_SENDER' && reasonOf(sampleMessage('H-36', { sender: 'NOT_A_PARTICIPANT' })) === 'UNKNOWN_SENDER', 'E19b the wildcard excludes the human owner and unregistered names');
  assert(reasonOf(sampleMessage('H-04', { messageType: 'memory.retrieve', recipient: 'RELATION' })) === 'RECIPIENT_NOT_ALLOWED', 'E20 memory.retrieve goes to MEMORY only (one query per recipient)');
  assert(reasonOf(sampleMessage('H-06', { messageType: 'memory.retrieve', sender: 'CORTEX', recipient: 'MEMORY' })) === 'OK' && validateBrainMessage(sampleMessage('H-04', { messageType: 'memory.retrieve', recipient: 'MEMORY' })).ok, 'E21 the same type from two different senders resolves to the right row');
  const viaCortex = validateBrainMessage(sampleMessage('H-06', { messageType: 'memory.retrieve', recipient: 'MEMORY' }));
  assert(viaCortex.ok && viaCortex.row.id === 'H-06', 'E22 CORTEX memory.retrieve is H-06');

  // ======== row-specific payload rules ========
  const h09 = rowOf('H-09'); const two = { ...samplePayload(h09), questions: ['a', 'b'] };
  assert(validatePayload(h09, two).length === 1, 'R01 H-09 two questions fail at the default limit of 1');
  const four = createSettings({ 'ask.maxQuestionsPerTurn': 4 }); assert(four.ok, 'R02 setting accepted');
  assert(four.ok && validatePayload(h09, two, four.settings).length === 0, 'R03 H-09 two questions pass when the setting allows 4');
  const h22 = rowOf('H-22');
  assert(validatePayload(h22, samplePayload(h22, 'OUTCOME')).length === 0, 'R04 H-22 OUTCOME phase with an outcome passes');
  const noOutcome = { ...samplePayload(h22, 'OUTCOME') }; delete noOutcome.outcome;
  assert(validatePayload(h22, noOutcome).length === 1, 'R05 H-22 OUTCOME phase needs an outcome');
  assert(validatePayload(h22, { ...samplePayload(h22, 'INTENT'), outcome: 'MAYBE' }).length === 1, 'R06 H-22 step outcome must be SUCCESS, FAILURE or UNKNOWN');
  const h31 = rowOf('H-31');
  assert(validatePayload(h31, { latchId: 'l1' }).length === 1 && validatePayload(h31, { latchId: 'l1', changedPlanRef: 'p' }).length === 0 && validatePayload(h31, { latchId: 'l1', newEvidenceRefs: 'x' }).length === 1, 'R07 H-31 needs new evidence or a changed plan');
  const h51 = rowOf('H-51');
  assert(validatePayload(h51, { ...samplePayload(h51), mode: 'PLAN' }).length === 1, 'R08 H-51 mode is fixed to LATCH_CLEARANCE');
  const h18 = rowOf('H-18');
  assert(validatePayload(h18, { ...samplePayload(h18), decidedAt: 5 }).length === 1, 'R09 H-18 decidedAt must carry boot identity');
  const h39 = rowOf('H-39');
  assert(validatePayload(h39, { investigationBrief: {} }).length > 0 && validatePayload(h39, { investigationBrief: 'x' }).length > 0 && validatePayload(h39, samplePayload(h39)).length === 0, 'R10 H-39 brief must be a complete object');
  assert(validatePayload(rowOf('H-12'), { mode: 'RETROSPECTIVE', councilBrief: samplePayload(rowOf('H-12')).councilBrief }).length > 0, 'R11 H-12 mode is PLAN or POST_RESULT');

  // ======== nested and exclusive payload contracts ========
  const h03 = rowOf('H-03');
  assert(validatePayload(h03, { ...samplePayload(h03), understanding: { action: 'send email' } }).length > 0, 'R12 H-03 forbids action recursively');
  assert(validatePayload(h03, { ...samplePayload(h03), nested: [{ permission: 'owner' }] }).length > 0, 'R13 H-03 forbids permission recursively');
  const h12 = rowOf('H-12');
  const h12Payload = samplePayload(h12);
  assert(validatePayload(h12, h12Payload).length === 0, 'R14 H-12 full CouncilBrief schema passes');
  const briefMissingHash = structuredClone(h12Payload) as Record<string, unknown>;
  delete (briefMissingHash.councilBrief as Record<string, unknown>).planHash;
  assert(validatePayload(h12, briefMissingHash).length > 0, 'R15 H-12 CouncilBrief planHash required');
  const h14 = rowOf('H-14');
  const h14Payload = samplePayload(h14);
  assert(validatePayload(h14, h14Payload).length === 0, 'R16 H-14 dossier extension with nine reports passes');
  const eightSeats = structuredClone(h14Payload) as Record<string, unknown>;
  ((eightSeats.dossierExt as Record<string, unknown>).seatReports as unknown[]).pop();
  assert(validatePayload(h14, eightSeats).length > 0, 'R17 H-14 exactly nine seat reports required');
  const h39Payload = samplePayload(h39);
  (h39Payload.investigationBrief as Record<string, unknown>).allowedEffects = ['READ_ONLY', 'EXTERNAL_SEND'];
  assert(validatePayload(h39, h39Payload).length > 0, 'R18 H-39 rejects effects beyond READ_ONLY/LOCAL_COMPUTE');
  const h41 = rowOf('H-41');
  const h41Payload = samplePayload(h41);
  assert(validatePayload(h41, h41Payload).length === 0, 'R19 H-41 retrospective sample has decision and outcome refs');
  (h41Payload.sample as Record<string, unknown>[])[0]!.outcomeRef = undefined;
  assert(validatePayload(h41, h41Payload).length > 0, 'R20 H-41 each sample requires outcomeRef');
  const h31Payload = samplePayload(rowOf('H-31'));
  h31Payload.changedPlanRef = 'new-plan';
  assert(validatePayload(rowOf('H-31'), h31Payload).length > 0, 'R21 H-31 requires exactly one of new evidence or changed plan');
  assert(validatePayload(rowOf('H-31'), { latchId: 'latch-1' }).length > 0, 'R22 H-31 refuses when neither alternative is present');
  assert(reasonOf(sampleMessage('H-04', { overrides: { effectClass: 'LOCAL_COMPUTE' } })) === 'INVALID_EFFECT_CLASS', 'E23 QUERY cannot claim LOCAL_COMPUTE effect');
  assert(reasonOf(sampleMessage('H-50', { sender: 'PROJECT_GRAPH' })) === 'UNAUTHORIZED_SENDER' && reasonOf(sampleMessage('H-50', { sender: 'ACTIVITY_VIEW' })) === 'UNAUTHORIZED_SENDER', 'E24 H-50 rejects both derived views as requesters');

  // ======== delivery behavior on the fake bus (G3, G4, G6, G7, G8) ========
  { const { bus, sinks } = freshBus();
    const m = sampleMessage('H-02', {});
    const first = bus.send(m); const second = bus.send(m);
    assert(first.status === 'DELIVERED' && second.status === 'DUPLICATE_IGNORED', 'D01 G6 duplicate delivery is ignored');
    assert((sinks.get('WORKFLOW') as RecordingParticipant).seen.length === 1, 'D02 the receiver saw it once');
    const again = sampleMessage('H-02', { overrides: { idempotencyKey: 'k-1', messageId: 'x-1' } });
    const retry = { ...again, messageId: 'x-2' };
    assert(bus.send(again).status === 'DELIVERED' && bus.send(retry).status === 'DUPLICATE_IGNORED', 'D03 same idempotency key, same payload: one delivery');
    const changed = { ...again, messageId: 'x-3', payload: { ...(again.payload as object), priority: 'other' } };
    const rej = bus.send(changed); assert(rej.status === 'REJECTED' && rej.code === 'IDEMPOTENCY_KEY_REUSED_WITH_CHANGED_PAYLOAD', 'D04 G6 changed payload under the same key rejected');
  }
  { const { bus } = freshBus(); bus.unregister('WORKFLOW');
    const r = bus.send(sampleMessage('H-02', {})); assert(r.status === 'UNAVAILABLE' && r.recipient === 'WORKFLOW', 'D05 G3 unavailable receiver is typed UNAVAILABLE, not a silent drop'); }
  { const { bus, clock } = freshBus(); clock.advance(2_000_000);
    assert(bus.send(sampleMessage('H-02', {})).status === 'DEADLINE_EXPIRED', 'D06 G4 a command past its monotonic deadline expires');
    const { bus: b2, clock: c2 } = freshBus(); c2.newBoot('boot-2');
    assert(b2.send(sampleMessage('H-02', {})).status === 'DEADLINE_EXPIRED', 'D07 a deadline from another boot is not honoured'); }
  { const { bus } = freshBus(); bus.cancel('tok-1');
    assert(bus.send(sampleMessage('H-02', { overrides: { cancellationToken: 'tok-1' } })).status === 'CANCELLED', 'D08 G7 a cancelled token is not delivered'); }
  { const { bus, trace } = freshBus(); trace.failing = true;
    const eff = bus.send(sampleMessage('H-21', {}));
    assert(eff.status === 'REJECTED' && eff.code === 'TRACE_UNAVAILABLE_EFFECT_HELD', 'D09 G8 an effect is held when TRACE cannot be written');
    const ev = bus.send(sampleMessage('H-02', {})); assert(ev.status === 'DELIVERED' && bus.degradedTraceWrites === 1, 'D10 G8 a non-effect row proceeds and the gap is counted'); }
  { const { bus, trace } = freshBus();
    const q = bus.send(sampleMessage('H-02', { sender: 'WARDEN' }));
    assert(q.status === 'QUARANTINED' && bus.quarantine.length === 1 && trace.records.some((r) => r.event === 'quarantine'), 'D11 G1/G2 an unauthorized message is quarantined and traced'); }
  { const { bus } = freshBus();
    const out = bus.send(sampleMessage('H-12', { overrides: { correlationId: 'corr-A' } }));
    assert(out.status === 'DELIVERED', 'D12 request delivered');
    const reply = sampleMessage('H-14', { recipient: 'CORTEX', overrides: { correlationId: 'corr-A' } });
    assert(bus.send(reply).status === 'DELIVERED', 'D13 reply with the request correlation delivered');
    const reply2 = { ...reply, messageId: 'r-2' };
    const dup = bus.send(reply2); assert(dup.status === 'REJECTED' && dup.code === 'REPLY_ALREADY_RECEIVED', 'D14 a second reply to the same request is rejected');
    const orphan = bus.send(sampleMessage('H-14', { recipient: 'CORTEX', overrides: { correlationId: 'nobody-asked' } }));
    assert(orphan.status === 'REJECTED' && orphan.code === 'REPLY_WITHOUT_OPEN_REQUEST', 'D15 a reply with no open request is rejected');
    const toWarden = sampleMessage('H-14', { recipient: 'WARDEN', overrides: { correlationId: 'corr-B' } });
    assert(validateBrainMessage(toWarden).ok, 'D16 H-14 may reply to WARDEN for the clearance path (H-51)'); }
  { const { bus } = freshBus();
    const req = sampleMessage('H-12', { overrides: { correlationId: 'corr-sender-check' } });
    assert(bus.send(req).status === 'DELIVERED', 'D18 correlation request delivered');
    const validReply = sampleMessage('H-14', { sender: 'COUNCIL', recipient: 'CORTEX', overrides: { correlationId: 'corr-sender-check', messageId: 'reply-correct-sender' } });
    assert(bus.send(validReply).status === 'DELIVERED', 'D19 canonical COUNCIL reply delivered');
  }
  { const { bus } = freshBus();
    const first = sampleMessage('H-02', { overrides: { messageId: 'stable-id' } });
    assert(bus.send(first).status === 'DELIVERED', 'D20 first stable message delivered');
    const mutated = { ...first, payload: { ...(first.payload as Record<string, unknown>), priority: 'changed' } };
    const rejected = bus.send(mutated);
    assert(rejected.status === 'REJECTED' && rejected.code === 'MESSAGE_ID_REUSED_WITH_CHANGED_PAYLOAD', 'D21 message ID cannot be reused with changed content');
  }
  { const { bus, trace } = freshBus(); trace.failing = true;
    const rejected = bus.send(sampleMessage('H-02', { sender: 'WARDEN' }));
    assert(rejected.status === 'QUARANTINED' && bus.quarantine[0]?.traceWritten === false && bus.degradedTraceWrites === 1, 'D22 failed quarantine trace is visible as degraded evidence');
  }
  { const { bus } = freshBus();
    const req = sampleMessage('H-51', { overrides: { correlationId: 'corr-warden-clearance' } });
    assert(bus.send(req).status === 'DELIVERED', 'D23 H-51 request reaches Council');
    const reply = sampleMessage('H-14', { recipient: 'WARDEN', overrides: { correlationId: 'corr-warden-clearance', messageId: 'reply-warden-clearance' } });
    assert(bus.send(reply).status === 'DELIVERED', 'D24 H-14 routes the H-51 dossier back to WARDEN');
  }
  { const a = new FakeCapabilityAdapter(); a.outcome = 'UNKNOWN';
    const res = a.invoke({ capabilityId: 'x', version: '1', args: {}, operationId: 'op-1' });
    assert(res.outcome === 'UNKNOWN' && a.calls.length === 1, 'D17 the fake adapter records calls and can return UNKNOWN'); }

  console.log(`Brain contracts P00 messages passed: ${checks} cases`);
}
main();
