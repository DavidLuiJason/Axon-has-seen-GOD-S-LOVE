// GENERATED from the plan's Annex A (historical name -> canonical ParticipantId). Exact lookups only: no alias is final
// from name similarity (plan Annex A). PROVISIONAL aliases still need Director confirmation in source (Phase 0 / P01+).
export interface AliasRow { readonly historical: string; readonly canonical: readonly string[]; readonly type: string; readonly status: 'PROVISIONAL' | 'DIRECTOR_ASSIGNED' | 'ADDED' | 'UNRESOLVED' }
export const ALIAS_ROWS: readonly AliasRow[] = [
 {
  "historical": "KNOWLEDGE",
  "canonical": [
   "KNOWLEDGE_LIBRARY"
  ],
  "type": "short name",
  "status": "PROVISIONAL"
 },
 {
  "historical": "KNOWLEDGE (dictionary)",
  "canonical": [
   "DICTIONARY_SLOT"
  ],
  "type": "role split",
  "status": "PROVISIONAL"
 },
 {
  "historical": "RESOURCES",
  "canonical": [
   "RESOURCE_GOVERNOR"
  ],
  "type": "short name",
  "status": "PROVISIONAL"
 },
 {
  "historical": "WILL",
  "canonical": [
   "CORTEX_WILL"
  ],
  "type": "internal module",
  "status": "DIRECTOR_ASSIGNED"
 },
 {
  "historical": "SOURCE FINDER",
  "canonical": [
   "SOURCE_FINDER"
  ],
  "type": "spacing",
  "status": "PROVISIONAL"
 },
 {
  "historical": "CAPABILITY",
  "canonical": [
   "CAPABILITY_REGISTRY"
  ],
  "type": "short name",
  "status": "PROVISIONAL"
 },
 {
  "historical": "CAPABILITY ADAPTER",
  "canonical": [
   "CAPABILITY_ADAPTER"
  ],
  "type": "spacing",
  "status": "PROVISIONAL"
 },
 {
  "historical": "CAPABILITY VERIFIERS",
  "canonical": [
   "TOOL_VERIFIERS"
  ],
  "type": "renamed",
  "status": "PROVISIONAL"
 },
 {
  "historical": "PROTOCOL RUNTIME",
  "canonical": [
   "PROTOCOL_RUNTIME"
  ],
  "type": "added (N-01)",
  "status": "ADDED"
 },
 {
  "historical": "OWNER screen / approval screen",
  "canonical": [
   "OWNER_APPROVAL_UI"
  ],
  "type": "role",
  "status": "PROVISIONAL"
 },
 {
  "historical": "OWNER (as H-18 sender)",
  "canonical": [
   "OWNER_APPROVAL_UI"
  ],
  "type": "role",
  "status": "DIRECTOR_ASSIGNED"
 },
 {
  "historical": "SUBSCRIBERS (H-25)",
  "canonical": [
   "CORTEX",
   "RESPONSE",
   "PROJECT_GRAPH",
   "ACTIVITY_VIEW",
   "WARDEN"
  ],
  "type": "wildcard removed",
  "status": "DIRECTOR_ASSIGNED"
 },
 {
  "historical": "activity view",
  "canonical": [
   "ACTIVITY_VIEW"
  ],
  "type": "added (N-02)",
  "status": "ADDED"
 },
 {
  "historical": "any system",
  "canonical": [
   "ANY_REGISTERED_PARTICIPANT"
  ],
  "type": "typed allowlist",
  "status": "DIRECTOR_ASSIGNED"
 },
 {
  "historical": "MEMORY / RELATION / KNOWLEDGE",
  "canonical": [
   "MEMORY",
   "RELATION",
   "KNOWLEDGE_LIBRARY"
  ],
  "type": "expansion",
  "status": "DIRECTOR_ASSIGNED"
 },
 {
  "historical": "OWNER (through RESPONSE and DIALOGUE)",
  "canonical": [
   "RESPONSE",
   "DIALOGUE"
  ],
  "type": "two hops",
  "status": "DIRECTOR_ASSIGNED"
 },
 {
  "historical": "PROJECT_GRAPH",
  "canonical": [
   "PROJECT_GRAPH"
  ],
  "type": "kind change",
  "status": "DIRECTOR_ASSIGNED"
 },
 {
  "historical": "WARDEN (Step Gate)",
  "canonical": [
   "WARDEN"
  ],
  "type": "boundary",
  "status": "DIRECTOR_ASSIGNED"
 },
 {
  "historical": "RECONCILER",
  "canonical": [
   "RECONCILER"
  ],
  "type": "role added to H-32",
  "status": "DIRECTOR_ASSIGNED"
 }
] as const;
