// P00 — test fakes and sample builders. These are TEST HARNESS objects (evidence class TEST_HARNESS at most), never production.
import { HANDOVER_ROWS } from './handoverCatalog.ts';
import type { FieldSpec, HandoverRow } from './catalogTypes.ts';
import type { BrainMessage, MonoStamp } from './message.ts';
import { rowById, validateBrainMessage } from './message.ts';
import type { Json } from './payloads.ts';
import type { BusPort, CapabilityAdapterPort, CapabilityInvocation, ClockPort, HandlerResult, ParticipantPort, SendResult, TracePort, TraceRecord, TraceWrite } from './ports.ts';
import { ANY_REGISTERED_PARTICIPANT } from './participants.ts';
import { defaultSettings, type Settings } from './settings.ts';

export class FakeClock implements ClockPort {
  private ms = 1000; private boot = 'boot-1';
  nowMono(): MonoStamp { return { monoMs: this.ms, bootId: this.boot }; }
  wallIso(): string { return '2026-12-14T00:00:00.000Z'; }
  advance(ms: number): void { this.ms += ms; }
  newBoot(id: string): void { this.boot = id; this.ms = 0; }
}
export class FakeTrace implements TracePort {
  readonly records: TraceRecord[] = []; failing = false;
  record(entry: TraceRecord): TraceWrite { if (this.failing) return { ok: false, error: 'trace store unavailable' }; this.records.push(entry); return { ok: true }; }
}
export class FakeCapabilityAdapter implements CapabilityAdapterPort {
  readonly calls: CapabilityInvocation[] = []; outcome: 'SUCCESS' | 'FAILURE' | 'UNKNOWN' = 'SUCCESS';
  invoke(call: CapabilityInvocation) { this.calls.push(call); return { outcome: this.outcome, receiptRef: `receipt-${this.calls.length}` }; }
}
export class RecordingParticipant implements ParticipantPort {
  readonly seen: BrainMessage[] = [];
  handle(message: BrainMessage): HandlerResult { this.seen.push(message); return { status: 'HANDLED' }; }
}

/** In-memory bus used by contract tests. It enforces the generic obligations G1–G8 (plan Annex B) that belong to the envelope layer. */
export class FakeBus implements BusPort {
  private readonly ports = new Map<string, ParticipantPort>();
  private readonly seenIds = new Map<string, { readonly fingerprint: string; readonly result: HandlerResult }>();
  private readonly keyPayload = new Map<string, { payload: string; stored: HandlerResult }>();
  private readonly openRequests = new Map<string, { readonly replySender: string; readonly replyRecipient: string }>();
  private readonly repliedTo = new Set<string>();
  private readonly cancelled = new Set<string>();
  readonly quarantine: { reason: string; detail: string; traceWritten: boolean }[] = [];
  degradedTraceWrites = 0;
  constructor(private readonly clock: ClockPort, private readonly trace: TracePort, private readonly settings: Settings = defaultSettings()) {}
  register(id: string, port: ParticipantPort): void { this.ports.set(id, port); }
  unregister(id: string): void { this.ports.delete(id); }
  cancel(token: string): void { this.cancelled.add(token); }
  send(raw: unknown): SendResult {
    const v = validateBrainMessage(raw, this.settings);
    if (!v.ok) {
      const traceResult = this.trace.record({ event: 'quarantine', detail: { reason: v.reason, detail: v.detail } });
      this.quarantine.push({ reason: v.reason, detail: v.detail, traceWritten: traceResult.ok });
      if (!traceResult.ok) this.degradedTraceWrites += 1;
      return { status: 'QUARANTINED', reason: v.reason, detail: v.detail };
    }
    const m = v.message; const row = v.row;
    const fingerprint = stableStringify(m);
    const prior = this.seenIds.get(m.messageId);
    if (prior) {
      if (prior.fingerprint !== fingerprint) return { status: 'REJECTED', code: 'MESSAGE_ID_REUSED_WITH_CHANGED_PAYLOAD', detail: m.messageId };
      return { status: 'DUPLICATE_IGNORED', stored: prior.result };
    }
    if (m.idempotencyKey) {
      const k = `${m.sender}>${m.recipient}>${m.messageType}>${m.idempotencyKey}`; const body = stableStringify({ payload: m.payload, operationId: m.operationId, effectClass: m.effectClass });
      const hit = this.keyPayload.get(k);
      if (hit && hit.payload !== body) return { status: 'REJECTED', code: 'IDEMPOTENCY_KEY_REUSED_WITH_CHANGED_PAYLOAD', detail: m.idempotencyKey };
      if (hit) { this.seenIds.set(m.messageId, { fingerprint, result: hit.stored }); return { status: 'DUPLICATE_IGNORED', stored: hit.stored }; }
    }
    if (m.cancellationToken && this.cancelled.has(m.cancellationToken)) return { status: 'CANCELLED' };
    if (m.deadline) { const now = this.clock.nowMono(); if (m.deadline.bootId !== now.bootId || now.monoMs > m.deadline.monoDeadlineMs) return { status: 'DEADLINE_EXPIRED' }; }
    if (m.kind === 'REPLY') {
      if (this.repliedTo.has(m.correlationId)) return { status: 'REJECTED', code: 'REPLY_ALREADY_RECEIVED', detail: m.correlationId };
      const expected = this.openRequests.get(m.correlationId);
      if (!expected) return { status: 'REJECTED', code: 'REPLY_WITHOUT_OPEN_REQUEST', detail: m.correlationId };
      if (m.recipient !== expected.replyRecipient) return { status: 'REJECTED', code: 'REPLY_RECIPIENT_MISMATCH', detail: `expected ${expected.replyRecipient}, received ${m.recipient}` };
      if (m.sender !== expected.replySender) return { status: 'REJECTED', code: 'REPLY_SENDER_MISMATCH', detail: `expected ${expected.replySender}, received ${m.sender}` };
    }
    const port = this.ports.get(m.recipient);
    if (!port) return { status: 'UNAVAILABLE', recipient: m.recipient };
    const wrote = this.trace.record({ event: row.traceEvent, messageId: m.messageId, taskId: m.taskId });
    if (!wrote.ok) {
      if (row.idempotencyClass === 'EFFECT') return { status: 'REJECTED', code: 'TRACE_UNAVAILABLE_EFFECT_HELD', detail: wrote.error };
      this.degradedTraceWrites += 1;
    }
    const result = port.handle(m);
    this.seenIds.set(m.messageId, { fingerprint, result });
    if (m.idempotencyKey) this.keyPayload.set(`${m.sender}>${m.recipient}>${m.messageType}>${m.idempotencyKey}`, { payload: stableStringify({ payload: m.payload, operationId: m.operationId, effectClass: m.effectClass }), stored: result });
    if ((m.kind === 'COMMAND' || m.kind === 'QUERY') && result.status === 'HANDLED') this.openRequests.set(m.correlationId, { replySender: m.recipient, replyRecipient: m.sender });
    if (m.kind === 'REPLY') { this.repliedTo.add(m.correlationId); this.openRequests.delete(m.correlationId); }
    return { status: 'DELIVERED', result };
  }
}
function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, sortKeys(x)]));
  return v;
}
function stableStringify(v: unknown): string { return JSON.stringify(sortKeys(v)); }

// ---------- sample builders (valid by construction, from the plan's own field lists) ----------
function sampleField(f: FieldSpec): unknown {
  if (f.literal !== undefined) return f.literal;
  if (f.stamp) return { monoMs: 1, bootId: 'boot-1' };
  if (f.array) {
    if (f.itemProperties) {
      const item = Object.fromEntries(f.itemProperties.map((spec) => [spec.name, sampleField(spec)]));
      return Array.from({ length: f.exactLength ?? 1 }, () => ({ ...item }));
    }
    if (f.itemType === 'object') return Array.from({ length: f.exactLength ?? 1 }, () => ({}));
    const items = f.enum ? [f.enum[0]] : [];
    return f.exactLength !== undefined ? Array.from({ length: f.exactLength }, (_, i) => items[i % Math.max(items.length, 1)] ?? `item-${i + 1}`) : items;
  }
  if (f.enum) return f.enum[0];
  if (f.properties) return Object.fromEntries(f.properties.map((spec) => [spec.name, sampleField(spec)]));
  if (f.nested) return {};
  if (f.valueType === 'boolean') return true;
  if (f.valueType === 'number') return 1;
  return `${f.name}-1`;
}
export function samplePayload(row: HandoverRow, phase?: string): Record<string, unknown> {
  const p: Record<string, unknown> = {};
  for (const f of row.fields) {
    if (f.anyOf) { const n = f.anyOf[0] as string; p[n] = f.arrayFirst ? [] : `${n}-1`; continue; }
    if (f.optional && !f.requiredWhen) continue;
    if (f.requiredWhen && phase !== f.requiredWhen.equals) continue;
    p[f.name] = sampleField(f);
  }
  if (row.id === 'H-22') p.phase = phase ?? 'INTENT';
  return p;
}
let counter = 0;
export interface SampleOptions { readonly messageType?: string; readonly sender?: string; readonly recipient?: string; readonly overrides?: Readonly<Record<string, unknown>>; readonly payload?: Readonly<Record<string, unknown>> }
export function sampleMessage(rowId: string, o: SampleOptions = {}): Record<string, unknown> {
  const row = rowById(rowId); if (!row) throw new Error(`no row ${rowId}`);
  const variant = row.messages.find((v) => v.messageType === o.messageType) ?? (row.messages[0] as HandoverRow['messages'][number]);
  const sender = o.sender ?? (row.senders[0] === ANY_REGISTERED_PARTICIPANT ? 'MEMORY' : (row.senders[0] as string));
  counter += 1;
  const msg: Record<string, unknown> = {
    messageId: `m-${counter}`, messageType: variant.messageType, schemaVersion: row.schemaVersion, kind: variant.kind, sender,
    recipient: o.recipient ?? (variant.recipients[0] as string), correlationId: `c-${counter}`, createdAt: { monoMs: 1, bootId: 'boot-1' },
    evidenceClass: 'TEST_HARNESS', effectClass: variant.kind === 'QUERY' ? 'READ_ONLY' : (row.idempotencyClass === 'EFFECT' ? 'LOCAL_COMPUTE' : 'READ_ONLY'), payload: { ...samplePayload(row), ...(o.payload ?? {}) },
  };
  if (sender === 'CORTEX_WILL') msg.via = 'CORTEX';
  if (row.taskRequired) msg.taskId = 'task-1';
  if (row.deadlineClass !== 'EVENT' && variant.kind !== 'EVENT' && variant.kind !== 'REPLY') msg.deadline = { monoDeadlineMs: 1_000_000, bootId: 'boot-1' };
  if (variant.kind === 'COMMAND' && (row.idempotencyClass === 'COMMAND' || row.idempotencyClass === 'EFFECT')) msg.idempotencyKey = `idem-${counter}`;
  if (row.idempotencyClass === 'EFFECT') { msg.operationId = `op-${counter}`; msg.effectClass = 'LOCAL_COMPUTE'; }
  return { ...msg, ...(o.overrides ?? {}) };
}
export const ALL_ROWS: readonly HandoverRow[] = HANDOVER_ROWS;
