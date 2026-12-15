// P00 — types for the handover catalog rows (plan section 7.3 / Annex B). Types only; the data is in handoverCatalog.ts.
export type MessageKind = 'COMMAND' | 'QUERY' | 'EVENT' | 'REPLY';
export type DeadlineClass = 'LOCAL' | 'EFFECT' | 'OWNER_WAIT' | 'BACKGROUND' | 'EVENT';
export type IdempotencyClass = 'READ_ONLY' | 'COMMAND' | 'EFFECT' | 'EVENT' | 'REPLY';
export type RowStatus = 'HISTORICAL_ONLY' | 'V8_DRAFT' | 'DIRECTOR_NORMALIZED' | 'SOURCE_VERIFIED' | 'BUILD_READY';

export interface FieldSpec {
  readonly name: string;
  readonly optional?: boolean;
  readonly array?: boolean;
  readonly enum?: readonly string[];
  readonly literal?: string;
  readonly nested?: boolean;
  readonly stamp?: boolean;
  readonly anyOf?: readonly string[];
  readonly arrayFirst?: boolean;
  readonly maxSetting?: string;
  readonly note?: string;
  readonly recordType?: string;
  readonly requiredWhen?: { readonly field: string; readonly equals: string };
  readonly exactlyOne?: boolean;
  readonly exactLength?: number;
  readonly itemType?: 'object';
  readonly itemProperties?: readonly FieldSpec[];
  readonly properties?: readonly FieldSpec[];
  readonly valueType?: 'string' | 'number' | 'boolean' | 'object';
}
export interface MessageVariant { readonly messageType: string; readonly kind: MessageKind; readonly recipients: readonly string[] }
export interface HandoverRow {
  readonly id: string;
  readonly schema: string;
  readonly schemaVersion: number;
  readonly senders: readonly string[];
  readonly messages: readonly MessageVariant[];
  readonly fields: readonly FieldSpec[];
  readonly deadlineClass: DeadlineClass;
  readonly idempotencyClass: IdempotencyClass;
  readonly traceEvent: string;
  readonly carriers: readonly string[];
  readonly obligations: readonly string[];
  readonly taskRequired: boolean;
  readonly status: RowStatus;
  readonly routeDescription: string;
  readonly preconditions: string;
  readonly receiverAlgorithm: string;
  readonly stateReadWrittenOwner: string;
  readonly awakeBesidesSenderReceiver: string;
  readonly deadlineDetail: string;
  readonly idempotencyRetryRule: string;
  readonly failureOutcome: string;
  readonly changeFromV7: string;
  readonly traceEventDetail: string;
  readonly statusSourceText: string;
  readonly forbiddenPayloadFields?: readonly string[];
}
