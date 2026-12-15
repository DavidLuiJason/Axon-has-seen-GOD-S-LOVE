// P00 — canonical ParticipantId registry (plan 7.1 + V10/V10.2 additions + Annex A). This is a DESIGN census: an entry is not
// proof that a runtime process exists. State writers and ports are refined by the owning parts.
import type { ParticipantKind } from './vocabulary.ts';

const PRINCIPALS = ['CYPHER', 'CORTEX', 'COUNCIL', 'GENESIS', 'TRACE', 'WARDEN'] as const;
const SUPPORT = ['WORKFLOW', 'ASSURANCE', 'RELATION', 'MEMORY', 'KNOWLEDGE_LIBRARY', 'JUDGMENT', 'FORESIGHT', 'DIALOGUE', 'QUANT', 'RESPONSE', 'LEARNING', 'EXPERIENCE_LEDGER', 'MISTAKE_LEDGER', 'WRITE_AHEAD_JOURNAL', 'INTERACTION_JOURNAL', 'KERNEL_TASK_ENGINE', 'DICTIONARY_SLOT', 'LEXICON', 'DIRECT_LANE', 'LIVE_TOOL_RUNNERS', 'TOOL_VERIFIERS', 'CONTEXT_LOOKUP', 'ACT_OR_ASK', 'DEEP_DIVE_STOP', 'COMMITMENTS', 'CORTEX_ENGINES', 'CORTEX_ADAPTERS', 'CANDIDATE_STORE', 'THINKING_GUIDES', 'OUTSIDE_AI_ADAPTER', 'DEVICE_PROFILE', 'RESOURCE_GOVERNOR', 'CHARTER_AND_BROKER', 'APPROVAL_INBOX', 'SOURCE_KEEPER', 'INTAKE', 'CAPABILITY_REGISTRY', 'CAPABILITY_WINDOW', 'ACQUISITION_PIPELINE', 'FINDINGS_COLLECTION', 'PERFORMANCE_LEDGER', 'RESEARCH_MODE', 'STYLE_PROFILE', 'TASK_QUEUE', 'LEASE_MANAGER', 'LOCK_MANAGER', 'SCHEDULER', 'RECONCILER',
  // V10 additions
  'SOURCE_FINDER', 'PROTOCOL_RUNTIME', 'PROTOCOL_REGISTRY', 'OWNER_APPROVAL_UI',
  // V10.2 additions
  'PREDICTION_JOURNAL', 'CAPABILITY_ADAPTER'] as const;
const DERIVED = ['PROJECT_GRAPH', 'ACTIVITY_VIEW'] as const;

export interface ParticipantEntry { readonly id: string; readonly kind: ParticipantKind }
export const PARTICIPANTS: readonly ParticipantEntry[] = [
  { id: 'OWNER', kind: 'HUMAN_ACTOR' },
  ...PRINCIPALS.map((id) => ({ id, kind: 'PRINCIPAL_SYSTEM' as const })),
  { id: 'CORTEX_WILL', kind: 'CORTEX_MODULE' },
  ...SUPPORT.map((id) => ({ id, kind: 'SUPPORT_OR_PORT' as const })),
  ...DERIVED.map((id) => ({ id, kind: 'DERIVED_VIEW' as const })),
];
/** Typed sender allowlist wildcard (Annex A): the sender must still be a registered participant. Not a participant itself. */
export const ANY_REGISTERED_PARTICIPANT = 'ANY_REGISTERED_PARTICIPANT';

const BY_ID = new Map(PARTICIPANTS.map((p) => [p.id, p] as const));
export function isParticipantId(v: unknown): v is string { return typeof v === 'string' && BY_ID.has(v); }
export function participantKind(id: string): ParticipantKind | null { return BY_ID.get(id)?.kind ?? null; }
export function registryDuplicates(): string[] {
  const seen = new Set<string>(); const dup: string[] = [];
  for (const p of PARTICIPANTS) { if (seen.has(p.id)) dup.push(p.id); seen.add(p.id); }
  return dup;
}
