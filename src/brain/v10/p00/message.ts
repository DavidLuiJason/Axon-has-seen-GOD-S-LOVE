// P00 — the typed BrainMessage envelope and its validator (plan section 7.2).
// Rule: no trusted boundary accepts an unvalidated payload. Untrusted JSON enters as `unknown` and must pass
// validateBrainMessage before it becomes a BrainMessage. Anything else is quarantined (never silently dropped).
import { HANDOVER_ROWS } from './handoverCatalog.ts';
import type { FieldSpec, HandoverRow, MessageKind, MessageVariant } from './catalogTypes.ts';
import type { BrainMessageType, BrainPayloadMap, Json } from './payloads.ts';
import { ANY_REGISTERED_PARTICIPANT, isParticipantId, participantKind } from './participants.ts';
import { EFFECTS, evidenceClassOrDefault, type Effect, type EvidenceClass, type RejectReason } from './vocabulary.ts';
import { defaultSettings, type Settings } from './settings.ts';

export interface MonoStamp { readonly monoMs: number; readonly bootId: string }
export interface MessageDeadline { readonly monoDeadlineMs: number; readonly bootId: string }
export interface AuthorityContext { readonly ownerGrantRef?: string; readonly grantRef?: string }

export interface BrainMessage<T extends BrainMessageType = BrainMessageType> {
  readonly messageId: string;
  readonly messageType: T;
  readonly schemaVersion: number;
  readonly kind: MessageKind;
  readonly sender: string;
  readonly recipient: string;
  /** Required when the sender is an internal CORTEX module (CORTEX_WILL): it may only speak through the CORTEX port. */
  readonly via?: string;
  readonly taskId?: string;
  readonly stepId?: string;
  readonly workflowVersion?: number;
  readonly planId?: string;
  readonly planVersion?: number;
  readonly correlationId: string;
  readonly causationId?: string;
  readonly createdAt: MonoStamp & { readonly wallIso?: string };
  readonly deadline?: MessageDeadline;
  readonly priority?: number;
  readonly cancellationToken?: string;
  readonly operationId?: string;
  readonly idempotencyKey?: string;
  /** A reference only. A message cannot grant permission by asserting it; WARDEN (P07) decides. */
  readonly authority?: AuthorityContext;
  readonly effectClass: Effect;
  readonly riskClass?: string;
  readonly resourceBudget?: Json;
  readonly provenance?: Json;
  readonly evidenceClass: EvidenceClass;
  readonly trustRefs?: readonly string[];
  readonly taintRefs?: readonly string[];
  readonly artifactHashes?: readonly string[];
  readonly payload: BrainPayloadMap[T];
}

export type MessageValidation =
  | { readonly ok: true; readonly message: BrainMessage; readonly row: HandoverRow; readonly variant: MessageVariant; readonly evidenceClassDefaulted: boolean }
  | { readonly ok: false; readonly reason: RejectReason; readonly detail: string; readonly quarantine: true };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const nonEmpty = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const present = (v: unknown): boolean => v !== undefined && v !== null;
export const isMonoStamp = (v: unknown): v is MonoStamp => isObj(v) && typeof v.monoMs === 'number' && Number.isFinite(v.monoMs) && nonEmpty(v.bootId);

const ROWS_BY_TYPE = new Map<string, { row: HandoverRow; variant: MessageVariant }[]>();
for (const row of HANDOVER_ROWS) for (const variant of row.messages) {
  const k = variant.messageType; ROWS_BY_TYPE.set(k, [...(ROWS_BY_TYPE.get(k) ?? []), { row, variant }]);
}
export function candidatesFor(messageType: string): readonly { row: HandoverRow; variant: MessageVariant }[] { return ROWS_BY_TYPE.get(messageType) ?? []; }
export function rowById(id: string): HandoverRow | undefined { return HANDOVER_ROWS.find((r) => r.id === id); }
export function senderAllowed(row: HandoverRow, sender: string): boolean {
  if (row.senders.includes(sender)) return true;
  // The wildcard means "any registered participant" (Annex A): a registered non-human participant. The OWNER acts only through the approval port and INTAKE.
  return row.senders.includes(ANY_REGISTERED_PARTICIPANT) && isParticipantId(sender) && participantKind(sender) !== 'HUMAN_ACTOR';
}

/** Checks a payload against the row's declared schema. Unspecified primitive types remain Json by design. */
export function validatePayload(row: HandoverRow, payload: unknown, settings: Settings = defaultSettings()): string[] {
  if (!isObj(payload)) return ['payload must be an object'];
  const problems: string[] = [];
  for (const forbidden of row.forbiddenPayloadFields ?? []) {
    if (hasOwnKeyDeep(payload, forbidden)) problems.push(`${forbidden} is forbidden by ${row.id} at any payload depth`);
  }
  for (const f of row.fields) fieldProblems(f, payload, settings, problems, f.name);
  return problems;
}

function hasOwnKeyDeep(value: unknown, key: string, seen = new Set<object>()): boolean {
  if (value === null || typeof value !== 'object' || seen.has(value)) return false;
  seen.add(value);
  if (Array.isArray(value)) return value.some((item) => hasOwnKeyDeep(item, key, seen));
  const record = value as Record<string, unknown>;
  if (Object.prototype.hasOwnProperty.call(record, key)) return true;
  return Object.values(record).some((item) => hasOwnKeyDeep(item, key, seen));
}

function fieldProblems(f: FieldSpec, parent: Record<string, unknown>, settings: Settings, out: string[], path: string): void {
  if (f.literal !== undefined) {
    if (parent[f.name] !== f.literal) out.push(`${path} must be ${f.literal}`);
    return;
  }
  if (f.anyOf) {
    const hits = f.anyOf.filter((n) => present(parent[n]));
    if (hits.length === 0 || (f.exactlyOne && hits.length !== 1)) {
      out.push(f.exactlyOne ? `exactly one of ${f.anyOf.join(' | ')} is required` : `one of ${f.anyOf.join(' | ')} is required`);
    }
    const first = f.anyOf[0] as string;
    if (f.arrayFirst && present(parent[first])) {
      const value = parent[first];
      if (!Array.isArray(value)) out.push(`${first} must be an array`);
      else if (f.exactLength !== undefined && value.length !== f.exactLength) out.push(`${first} must contain exactly ${f.exactLength} items`);
    }
    return;
  }
  const value = parent[f.name];
  const required = !f.optional || (f.requiredWhen !== undefined && parent[f.requiredWhen.field] === f.requiredWhen.equals);
  if (!present(value)) { if (required) out.push(`${path} is required`); return; }
  if (f.valueType && typeof value !== f.valueType) out.push(`${path} must be ${f.valueType}`);
  if (f.stamp) { if (!isMonoStamp(value)) out.push(`${path} must be {monoMs, bootId}`); return; }
  if (f.array) {
    if (!Array.isArray(value)) { out.push(`${path} must be an array`); return; }
    if (f.exactLength !== undefined && value.length !== f.exactLength) out.push(`${path} must contain exactly ${f.exactLength} items`);
    if (f.enum) for (const item of value) if (!f.enum.includes(String(item))) out.push(`${path} has an unlisted value ${String(item)}`);
    if (f.maxSetting) { const max = settings.get(f.maxSetting); if (max !== undefined && value.length > max) out.push(`${path} has ${value.length} items; the limit is ${max}`); }
    if (f.itemType === 'object' || f.itemProperties) {
      value.forEach((item, i) => {
        if (!isObj(item)) { out.push(`${path}[${i}] must be an object`); return; }
        for (const spec of f.itemProperties ?? []) fieldProblems(spec, item, settings, out, `${path}[${i}].${spec.name}`);
      });
    }
    return;
  }
  if (f.enum && !f.enum.includes(String(value))) { out.push(`${path} must be one of ${f.enum.join('|')}`); return; }
  if (f.nested || f.properties) {
    if (!isObj(value)) { out.push(`${path} must be an object`); return; }
    for (const spec of f.properties ?? []) fieldProblems(spec, value, settings, out, `${path}.${spec.name}`);
  }
}

function reject(reason: RejectReason, detail: string): MessageValidation { return { ok: false, reason, detail, quarantine: true }; }

export function validateBrainMessage(raw: unknown, settings: Settings = defaultSettings()): MessageValidation {
  if (!isObj(raw)) return reject('NOT_AN_OBJECT', 'message must be an object');
  const m = raw;
  for (const k of ['messageId', 'messageType', 'kind', 'sender', 'recipient', 'correlationId'] as const) if (!nonEmpty(m[k])) return reject(k === 'correlationId' ? 'MISSING_CORRELATION' : 'MISSING_ENVELOPE_FIELD', `${k} is required`);
  if (typeof m.schemaVersion !== 'number' || !Number.isInteger(m.schemaVersion) || m.schemaVersion < 1) return reject('MISSING_ENVELOPE_FIELD', 'schemaVersion must be a positive integer');
  if (!isMonoStamp(m.createdAt)) return reject('MISSING_ENVELOPE_FIELD', 'createdAt must be {monoMs, bootId}');
  if (!isObj(m.payload)) return reject('MALFORMED_PAYLOAD', 'payload must be an object');
  const sender = m.sender as string; const recipient = m.recipient as string; const type = m.messageType as string;
  if (!isParticipantId(sender)) return reject('UNKNOWN_SENDER', `${sender} is not a registered participant (aliases are not accepted on the bus)`);
  if (!isParticipantId(recipient)) return reject('UNKNOWN_RECIPIENT', `${recipient} is not a registered participant`);
  const cands = candidatesFor(type);
  if (cands.length === 0) return reject('UNKNOWN_MESSAGE_TYPE', `${type} is not in the handover catalog`);
  const bySender = cands.filter((c) => senderAllowed(c.row, sender));
  if (bySender.length === 0) return reject('UNAUTHORIZED_SENDER', `${sender} may not send ${type}`);
  const byRecipient = bySender.filter((c) => c.variant.recipients.includes(recipient));
  if (byRecipient.length === 0) return reject('RECIPIENT_NOT_ALLOWED', `${type} from ${sender} may not go to ${recipient}`);
  const { row, variant } = byRecipient[0] as { row: HandoverRow; variant: MessageVariant };
  if (m.kind !== variant.kind) return reject('WRONG_KIND', `${type} must be ${variant.kind}`);
  if (m.schemaVersion !== row.schemaVersion) return reject('WRONG_SCHEMA_VERSION', `${type} expects schema version ${row.schemaVersion}`);
  if (participantKind(sender) === 'CORTEX_MODULE' && m.via !== 'CORTEX') return reject('VIA_REQUIRED', `${sender} may only send through the CORTEX port (via: CORTEX)`);
  if (row.taskRequired && !nonEmpty(m.taskId)) return reject('MISSING_TASK_ID', `${type} needs a taskId`);
  if (row.deadlineClass !== 'EVENT' && variant.kind !== 'EVENT' && variant.kind !== 'REPLY') {
    const d = m.deadline;
    if (!isObj(d) || typeof d.monoDeadlineMs !== 'number' || !Number.isFinite(d.monoDeadlineMs) || !nonEmpty(d.bootId)) return reject('MISSING_DEADLINE', 'deadline must be {monoDeadlineMs, bootId} (monotonic clock plus boot/session identity)');
  }
  if (!present(m.effectClass) || !(EFFECTS as readonly unknown[]).includes(m.effectClass)) return reject('INVALID_EFFECT_CLASS', 'effectClass is required and must be one of the five plan effects; missing/unknown never means harmless');
  if (variant.kind === 'QUERY' && m.effectClass !== 'READ_ONLY') return reject('INVALID_EFFECT_CLASS', 'QUERY messages must carry READ_ONLY effect');
  if (variant.kind === 'COMMAND' && (row.idempotencyClass === 'COMMAND' || row.idempotencyClass === 'EFFECT') && !nonEmpty(m.idempotencyKey)) {
    return reject('MISSING_IDEMPOTENCY_KEY', `${type} requires an idempotencyKey under its catalog idempotency class`);
  }
  if (row.idempotencyClass === 'EFFECT') {
    if (!nonEmpty(m.operationId)) return reject('MISSING_OPERATION_ID', `${type} has an effect: operationId is required`);
  }
  const ev = evidenceClassOrDefault(m.evidenceClass ?? undefined);
  if (ev === null) return reject('INVALID_EVIDENCE_CLASS', 'evidenceClass must be PRODUCTION, TEST_HARNESS, SIMULATION or UNCLASSIFIED');
  const problems = validatePayload(row, m.payload, settings);
  if (problems.length) return reject('MALFORMED_PAYLOAD', problems.join('; '));
  const message = { ...m, evidenceClass: ev } as unknown as BrainMessage;
  return { ok: true, message, row, variant, evidenceClassDefaulted: m.evidenceClass === undefined };
}
