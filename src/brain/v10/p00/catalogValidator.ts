// P00 — catalog validator (plan 7.3: "fails the build") and the Annex E text lint, as callable functions.
import { HANDOVER_ROWS } from './handoverCatalog.ts';
import type { HandoverRow } from './catalogTypes.ts';
import { ANY_REGISTERED_PARTICIPANT, isParticipantId } from './participants.ts';
import { validateAliasTable } from './aliases.ts';
import { SETTING_DEFS } from './settings.ts';

export interface CatalogIssue { readonly code: string; readonly rowId?: string; readonly detail: string }
const SPECIAL_SENDERS = new Set([ANY_REGISTERED_PARTICIPANT]);

export function validateCatalog(rows: readonly HandoverRow[] = HANDOVER_ROWS): CatalogIssue[] {
  const issues: CatalogIssue[] = []; const add = (code: string, rowId: string | undefined, detail: string): void => { issues.push({ code, ...(rowId ? { rowId } : {}), detail }); };
  const ids = new Set<string>(); const triples = new Map<string, string>(); const schemas = new Set<string>();
  const settingKeys = new Set(SETTING_DEFS.map((s) => s.key));
  for (const r of rows) {
    if (ids.has(r.id)) add('DUPLICATE_ROW', r.id, 'row ID repeated'); ids.add(r.id);
    if (schemas.has(r.schema)) add('DUPLICATE_SCHEMA', r.id, r.schema); schemas.add(r.schema);
    if (r.fields.length === 0) add('PAYLOAD_WITHOUT_SCHEMA', r.id, 'no payload fields');
    if (r.status === 'SOURCE_VERIFIED' || r.status === 'BUILD_READY') add('ROW_STATUS_OVERCLAIMED', r.id, `${r.status} before source reconciliation`);
    if (!r.traceEvent || r.traceEvent !== r.traceEventDetail) add('MISSING_TRACE_EVENT', r.id, 'TRACE event missing or differs from source text');
    if (!r.routeDescription) add('MISSING_ROUTE', r.id, 'no source route text');
    if (!r.preconditions) add('MISSING_PRECONDITION', r.id, 'no precondition text');
    if (!r.receiverAlgorithm) add('MISSING_RECEIVER_ALGORITHM', r.id, 'no receiver algorithm text');
    if (!r.stateReadWrittenOwner) add('MISSING_STATE_OWNER', r.id, 'no state read/write owner text');
    if (!r.awakeBesidesSenderReceiver) add('MISSING_AWAKE_SET', r.id, 'no awake participant description');
    if (!r.deadlineDetail) add('MISSING_DEADLINE_RULE', r.id, 'no deadline detail');
    if (!r.idempotencyRetryRule) add('MISSING_IDEMPOTENCY_RULE', r.id, 'no idempotency/retry detail');
    if (!r.failureOutcome) add('MISSING_FAILURE_OUTCOME', r.id, 'no failure/outcome mapping');
    if (!r.changeFromV7) add('MISSING_SEMANTIC_CHANGE', r.id, 'no V7 semantic change record');
    if (!r.statusSourceText.includes('DIRECTOR_NORMALIZED')) add('SOURCE_STATUS_MISMATCH', r.id, r.statusSourceText);
    if (r.messages.length === 0) add('NO_MESSAGE_TYPE', r.id, 'no message type');
    if (r.carriers.length === 0) add('NO_CARRIER_PARTS', r.id, 'no carrier part');
    if (r.obligations.length === 0) add('NO_ROW_OBLIGATIONS', r.id, 'no row-specific behavior obligations');
    const schemaMatch = /^H(\d\d)\.[A-Za-z]+V(\d+)$/.exec(r.schema);
    if (!schemaMatch || `H-${schemaMatch[1]}` !== r.id || Number(schemaMatch[2]) !== r.schemaVersion) add('SCHEMA_NAME_BREAKS_CONVENTION', r.id, `${r.schema} / schemaVersion ${r.schemaVersion}`);
    if (r.status !== 'DIRECTOR_NORMALIZED') add('ROW_STATUS_NOT_DIRECTOR_NORMALIZED', r.id, r.status);
    if (!r.carriers.includes('P00')) add('P00_NOT_LISTED_AS_CARRIER', r.id, r.carriers.join(','));
    const fieldNames = new Set<string>();
    for (const f of r.fields) { if (fieldNames.has(f.name)) add('DUPLICATE_PAYLOAD_FIELD', r.id, f.name); fieldNames.add(f.name); }
    const obligationIds = new Set<string>();
    for (const oid of r.obligations) { if (!oid.startsWith(`${r.id}-O`) || obligationIds.has(oid)) add('INVALID_OR_DUPLICATE_OBLIGATION_ID', r.id, oid); obligationIds.add(oid); }
    for (const s of r.senders) if (!isParticipantId(s) && !SPECIAL_SENDERS.has(s)) add('UNREGISTERED_PARTICIPANT', r.id, `sender ${s}`);
    for (const m of r.messages) {
      for (const rc of m.recipients) if (!isParticipantId(rc)) add('UNREGISTERED_PARTICIPANT', r.id, `recipient ${rc}`);
      for (const s of r.senders) { const k = `${m.messageType}|${s}|${m.recipients.join(',')}`; const prev = triples.get(k); if (prev && prev !== r.id) add('MESSAGE_TYPE_COLLISION', r.id, `${m.messageType} from ${s} also in ${prev}`); triples.set(k, r.id); }
    }
    for (const f of r.fields) if (f.maxSetting && !settingKeys.has(f.maxSetting)) add('UNKNOWN_SETTING_REFERENCE', r.id, f.maxSetting);
  }
  for (const a of validateAliasTable()) add(a.code, undefined, a.detail);
  return issues;
}

/** Annex E lint for normative/derived artifacts. It finds wording the plan removed; it cannot judge meaning. */
export interface LintFinding { readonly rule: string; readonly line: number; readonly text: string }
const LINT_RULES: readonly { rule: string; re: RegExp }[] = [
  { rule: 'SELECTIVE_SEAT_WORDING', re: /\bselects?\s+(the\s+)?(relevant\s+)?seats?\b|\bonly\s+seats\s+whose\b/i },
  { rule: 'FIVE_SEAT_LIST', re: /\bfive\s+seats\b/i },
  { rule: 'WILDCARD_SUBSCRIBERS', re: /\bSUBSCRIBERS\b/ },
];
export function lintNormativeText(text: string, historicalFence = /HISTORICAL|SUPERSEDED/i): LintFinding[] {
  const out: LintFinding[] = [];
  text.split('\n').forEach((line, i) => {
    if (historicalFence.test(line)) return;
    for (const { rule, re } of LINT_RULES) if (re.test(line)) out.push({ rule, line: i + 1, text: line.trim().slice(0, 160) });
  });
  return out;
}
