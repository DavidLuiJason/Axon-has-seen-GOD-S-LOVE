// P00 — the one vocabulary (plan sections 0.2, 7.1, 8.1, 8.3, 9.1, 10.1, 15.6). Three vocabularies are kept apart on purpose:
// final OUTCOMES (8.1), Workflow STATES (8.3) and per-step results (H-22). Never mix them.
export const OUTCOMES = ['SUCCESS_EVIDENCED', 'FAILURE_EVIDENCED', 'INCONCLUSIVE', 'OUTCOME_UNKNOWN', 'INTERRUPTED', 'PERMISSION_DENIED', 'CANCELLED', 'PARTIAL', 'COMPLETED_UNVERIFIED'] as const;
export type Outcome = (typeof OUTCOMES)[number];

export const WORKFLOW_STATES = ['CREATED', 'INTERPRETING', 'NEEDS_CLARIFICATION', 'READY_FOR_PLAN', 'PLANNING', 'AWAITING_APPROVAL', 'AWAITING_OWNER_APPROVAL', 'READY_TO_EXECUTE', 'DISPATCH_AUTHORIZING', 'IN_FLIGHT', 'OUTCOME_UNKNOWN', 'RECONCILING', 'CONFIRMED_SUCCESS', 'CONFIRMED_FAILURE', 'RETRY_WAIT', 'VERIFYING', 'COMPENSATING', 'COMPENSATED', 'PARTIALLY_COMPENSATED', 'BLOCKED', 'CANCEL_REQUESTED', 'COMPLETED', 'COMPLETED_WITH_COMPENSATION', 'FAILED', 'CANCELLED', 'EXPIRED', 'COMPLETED_UNVERIFIED'] as const;
export type WorkflowState = (typeof WORKFLOW_STATES)[number];

export const STEP_OUTCOMES = ['SUCCESS', 'FAILURE', 'UNKNOWN'] as const; // H-22 step record only
export type StepOutcome = (typeof STEP_OUTCOMES)[number];

export const STATUSES = ['DESIGNED', 'SOURCE_PRESENT', 'SOURCE_MISSING', 'BUILT', 'TESTED_ISOLATED', 'TESTED_INTEGRATION', 'RUN_END_TO_END', 'DEVICE_VERIFIED', 'NOT_RUN', 'BLOCKED', 'OWNER_DECISION_REQUIRED', 'UNRESOLVED'] as const;
export type Status = (typeof STATUSES)[number];

export const EVIDENCE_CLASSES = ['PRODUCTION', 'TEST_HARNESS', 'SIMULATION', 'UNCLASSIFIED'] as const;
export type EvidenceClass = (typeof EVIDENCE_CLASSES)[number];
/** A missing class is UNCLASSIFIED and never defaults to TEST_HARNESS or PRODUCTION (plan 0.2, 15.6). */
export function evidenceClassOrDefault(v: unknown): EvidenceClass | null {
  if (v === undefined) return 'UNCLASSIFIED';
  return (EVIDENCE_CLASSES as readonly unknown[]).includes(v) ? (v as EvidenceClass) : null;
}

export const EFFECTS = ['READ_ONLY', 'LOCAL_COMPUTE', 'REVERSIBLE_LOCAL_WRITE', 'EXTERNAL_SEND', 'PAYMENT_OR_DESTRUCTIVE'] as const;
export type Effect = (typeof EFFECTS)[number];
export const EFFECT_FLOOR: Readonly<Record<Effect, number>> = { READ_ONLY: 1, LOCAL_COMPUTE: 1, REVERSIBLE_LOCAL_WRITE: 2, EXTERNAL_SEND: 3, PAYMENT_OR_DESTRUCTIVE: 4 };
export const UNKNOWN_EFFECT_FLOOR = 3; // plan 9.1: unknown/malformed effects deny or take minimum floor 3

export const INDEPENDENCE_LEVELS = ['I0', 'I1', 'I2', 'I3', 'I4'] as const;
export type IndependenceLevel = (typeof INDEPENDENCE_LEVELS)[number];

export const MESSAGE_KINDS = ['COMMAND', 'QUERY', 'EVENT', 'REPLY'] as const;
export const PARTICIPANT_KINDS = ['HUMAN_ACTOR', 'PRINCIPAL_SYSTEM', 'CORTEX_MODULE', 'SUPPORT_OR_PORT', 'DERIVED_VIEW'] as const;
export type ParticipantKind = (typeof PARTICIPANT_KINDS)[number];

export const PROTOCOL_KINDS = ['ACTION', 'MONITORING', 'JUDGMENT', 'UNDERSTANDING'] as const;
export type ProtocolKind = (typeof PROTOCOL_KINDS)[number];

/** Codes P00's validators return. They are validator codes, not Workflow states or outcomes. */
export const REJECT_REASONS = ['NOT_AN_OBJECT', 'MISSING_ENVELOPE_FIELD', 'UNKNOWN_MESSAGE_TYPE', 'UNKNOWN_SENDER', 'UNKNOWN_RECIPIENT', 'UNAUTHORIZED_SENDER', 'RECIPIENT_NOT_ALLOWED', 'WRONG_KIND', 'WRONG_SCHEMA_VERSION', 'MALFORMED_PAYLOAD', 'MISSING_TASK_ID', 'MISSING_CORRELATION', 'MISSING_DEADLINE', 'MISSING_OPERATION_ID', 'MISSING_IDEMPOTENCY_KEY', 'INVALID_EFFECT_CLASS', 'INVALID_EVIDENCE_CLASS', 'VIA_REQUIRED'] as const;
export type RejectReason = (typeof REJECT_REASONS)[number];
