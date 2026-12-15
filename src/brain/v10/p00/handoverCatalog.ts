// P00 handover catalog generated from the authoritative PART_P00.md H-01…H-51 rows.
// The full row prose is retained as structured text metadata; all rows remain DIRECTOR_NORMALIZED.
// This is a contract catalog, not proof that any carrier/receiver algorithm is implemented.
import type { HandoverRow } from './catalogTypes.ts';

export const HANDOVER_ROWS: readonly HandoverRow[] = [
 {
  "id": "H-01",
  "schema": "H01.InputArrivedEventV1",
  "schemaVersion": 1,
  "senders": [
   "OWNER"
  ],
  "messages": [
   {
    "messageType": "input.arrived",
    "kind": "EVENT",
    "recipients": [
     "INTAKE"
    ]
   }
  ],
  "fields": [
   {
    "name": "channel",
    "optional": false
   },
   {
    "name": "rawPayloadRef",
    "anyOf": [
     "rawPayloadRef",
     "text"
    ],
    "arrayFirst": false,
    "exactlyOne": true
   },
   {
    "name": "receivedAt",
    "optional": false,
    "stamp": true
   },
   {
    "name": "originHint",
    "optional": false
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "EVENT",
  "traceEvent": "input.accepted",
  "carriers": [
   "P00",
   "P01",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-01-O01",
   "H-01-O02",
   "H-01-O03"
  ],
  "taskRequired": false,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "OWNER → INTAKE",
  "preconditions": "A channel adapter exists for the channel; message passes envelope validation.",
  "receiverAlgorithm": "INTAKE picks the channel adapter, sets origin and taint by adapter (never by content), decides addressedToAxon, hashes the raw input and stores an InputEnvelope. Not addressed to AXON: record NOT_ADDRESSED in TRACE only; nothing else is stored and nothing is acted on.",
  "stateReadWrittenOwner": "writes InputEnvelope (owner INTAKE); reads nothing else.",
  "awakeBesidesSenderReceiver": "none",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "EVENT: at-least-once; receivers deduplicate by messageId; an event never authorizes anything.",
  "failureOutcome": "no adapter -> UNAVAILABLE (typed, traced); malformed -> quarantined and traced.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "input.accepted",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-02",
  "schema": "H02.TaskCreateCommandV1",
  "schemaVersion": 1,
  "senders": [
   "INTAKE"
  ],
  "messages": [
   {
    "messageType": "task.create",
    "kind": "COMMAND",
    "recipients": [
     "WORKFLOW"
    ]
   }
  ],
  "fields": [
   {
    "name": "inputEnvelopeId",
    "optional": false
   },
   {
    "name": "origin",
    "optional": false
   },
   {
    "name": "priority",
    "optional": false
   },
   {
    "name": "taskKindHint",
    "optional": false
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "COMMAND",
  "traceEvent": "workflow.created",
  "carriers": [
   "P00",
   "P01",
   "P06",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-02-O01",
   "H-02-O02",
   "H-02-O03"
  ],
  "taskRequired": false,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "INTAKE → WORKFLOW",
  "preconditions": "InputEnvelope stored; origin in {OWNER, CORTEX_WILL, SYSTEM}.",
  "receiverAlgorithm": "WORKFLOW creates the task record in state CREATED with workflowVersion 1, fencing epoch 1 and the creating principal; every owner input has a record (a chit-chat reply simply finishes in one step). Duplicate idempotencyKey returns the existing taskId.",
  "stateReadWrittenOwner": "writes Task (owner WORKFLOW).",
  "awakeBesidesSenderReceiver": "none",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "duplicate key -> REFUSED_DUPLICATE with the existing taskId; store failure -> task not created, INTAKE reports UNAVAILABLE.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "workflow.created",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-03",
  "schema": "H03.UnderstandRequestCommandV1",
  "schemaVersion": 1,
  "senders": [
   "INTAKE"
  ],
  "messages": [
   {
    "messageType": "understand.request",
    "kind": "COMMAND",
    "recipients": [
     "CYPHER"
    ]
   }
  ],
  "fields": [
   {
    "name": "taskId",
    "optional": false
   },
   {
    "name": "inputEnvelopeIds",
    "optional": false,
    "array": true
   },
   {
    "name": "contextIds",
    "optional": false,
    "array": true
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "READ_ONLY",
  "traceEvent": "cypher.frame",
  "carriers": [
   "P00",
   "P01",
   "P02",
   "P04",
   "P05",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-03-O01",
   "H-03-O02",
   "H-03-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "INTAKE → CYPHER",
  "preconditions": "Task in CREATED; envelopes exist.",
  "receiverAlgorithm": "CYPHER runs its pipeline (the Mind stages; see W7 and section 6.1) and returns an IntentFrame with an UnderstandingRecord. It asks WORKFLOW (via the owner-state port) to move CREATED->INTERPRETING; WORKFLOW commits, CYPHER does not write state.",
  "stateReadWrittenOwner": "reads InputEnvelope; writes IntentFrame, UnderstandingRecord (owner CYPHER); requests INTERPRETING (WORKFLOW commits).",
  "awakeBesidesSenderReceiver": "MEMORY, RELATION, KNOWLEDGE_LIBRARY, DICTIONARY_SLOT (all read-only)",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "READ-ONLY: duplicate delivery returns the stored reply for the same correlationId; bounded retry allowed only with an immutable input snapshot.",
  "failureOutcome": "unreadable input -> frame with confidence LOW and Gap(action); never a crash.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "cypher.frame",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY).",
  "forbiddenPayloadFields": [
   "action",
   "permission"
  ]
 },
 {
  "id": "H-04",
  "schema": "H04.UnderstandingQueryV1",
  "schemaVersion": 1,
  "senders": [
   "CYPHER"
  ],
  "messages": [
   {
    "messageType": "memory.retrieve",
    "kind": "QUERY",
    "recipients": [
     "MEMORY"
    ]
   },
   {
    "messageType": "relation.expand",
    "kind": "QUERY",
    "recipients": [
     "RELATION"
    ]
   },
   {
    "messageType": "relation.contradictions",
    "kind": "QUERY",
    "recipients": [
     "RELATION"
    ]
   },
   {
    "messageType": "knowledge.identifyThing",
    "kind": "QUERY",
    "recipients": [
     "KNOWLEDGE_LIBRARY"
    ]
   }
  ],
  "fields": [
   {
    "name": "queryKind",
    "optional": false
   },
   {
    "name": "pattern",
    "optional": false
   },
   {
    "name": "scope",
    "optional": false
   },
   {
    "name": "limit",
    "optional": false
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "READ_ONLY",
  "traceEvent": "query.answered",
  "carriers": [
   "P00",
   "P02",
   "P04",
   "P05",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-04-O01",
   "H-04-O02",
   "H-04-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CYPHER → MEMORY; RELATION; KNOWLEDGE_LIBRARY",
  "preconditions": "Scope permitted for the task; memory consent record exists for MEMORY reads.",
  "receiverAlgorithm": "Each store answers read-only from its own store with trust, taint and source on every item; MEMORY answers only inside the consented scope. No store writes anything.",
  "stateReadWrittenOwner": "reads each store (each owner); writes none.",
  "awakeBesidesSenderReceiver": "none",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "READ-ONLY: duplicate delivery returns the stored reply for the same correlationId; bounded retry allowed only with an immutable input snapshot.",
  "failureOutcome": "no answer -> UNKNOWN; CYPHER keeps the Gap.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "query.answered",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-05",
  "schema": "H05.DecideFrameCommandV1",
  "schemaVersion": 1,
  "senders": [
   "CYPHER"
  ],
  "messages": [
   {
    "messageType": "decide.frame",
    "kind": "COMMAND",
    "recipients": [
     "CORTEX"
    ]
   }
  ],
  "fields": [
   {
    "name": "taskId",
    "optional": false
   },
   {
    "name": "intentFrame",
    "optional": false
   },
   {
    "name": "understandingRecord",
    "optional": false
   },
   {
    "name": "thingRef",
    "optional": true
   },
   {
    "name": "reconciliation",
    "optional": true
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "COMMAND",
  "traceEvent": "cortex.frameAccepted",
  "carriers": [
   "P00",
   "P02",
   "P03",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-05-O01",
   "H-05-O02",
   "H-05-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CYPHER → CORTEX",
  "preconditions": "IntentFrame passes schema; task in INTERPRETING.",
  "receiverAlgorithm": "CORTEX stage 1 accepts the frame (section 6.2). If CYPHER found a result-changing gap CORTEX requests NEEDS_CLARIFICATION, else READY_FOR_PLAN; WORKFLOW commits.",
  "stateReadWrittenOwner": "reads frame; writes DecisionRecord draft (owner CORTEX).",
  "awakeBesidesSenderReceiver": "none",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "frame fails schema -> typed refusal; no partial plan is created.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "cortex.frameAccepted",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-06",
  "schema": "H06.KnowledgeQueryV1",
  "schemaVersion": 1,
  "senders": [
   "CORTEX"
  ],
  "messages": [
   {
    "messageType": "knowledge.forThing",
    "kind": "QUERY",
    "recipients": [
     "KNOWLEDGE_LIBRARY"
    ]
   },
   {
    "messageType": "knowledge.search",
    "kind": "QUERY",
    "recipients": [
     "KNOWLEDGE_LIBRARY"
    ]
   },
   {
    "messageType": "memory.retrieve",
    "kind": "QUERY",
    "recipients": [
     "MEMORY"
    ]
   },
   {
    "messageType": "relation.expand",
    "kind": "QUERY",
    "recipients": [
     "RELATION"
    ]
   },
   {
    "messageType": "source.find",
    "kind": "QUERY",
    "recipients": [
     "SOURCE_FINDER"
    ]
   }
  ],
  "fields": [
   {
    "name": "queryKind",
    "optional": false
   },
   {
    "name": "thingType",
    "optional": true
   },
   {
    "name": "keywords",
    "optional": false,
    "array": true
   },
   {
    "name": "scope",
    "optional": false
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "READ_ONLY",
  "traceEvent": "query.answered",
  "carriers": [
   "P00",
   "P03",
   "P04",
   "P05",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-06-O01",
   "H-06-O02",
   "H-06-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX → KNOWLEDGE_LIBRARY; MEMORY; RELATION; SOURCE_FINDER",
  "preconditions": "Scope permitted.",
  "receiverAlgorithm": "Library returns MUSTs by sector, FILLERs, INFO, proposed items and conflicts (information only, never steps); MEMORY facts with trust; RELATION edges; SOURCE_FINDER returns catalogue hits, all REPORTED until read and admitted. A source.find that needs the network is not performed here: it becomes a capability step through the protocol runtime and WARDEN (network-read default floor 3).",
  "stateReadWrittenOwner": "reads stores; writes none.",
  "awakeBesidesSenderReceiver": "none",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "READ-ONLY: duplicate delivery returns the stored reply for the same correlationId; bounded retry allowed only with an immutable input snapshot.",
  "failureOutcome": "known:false is a valid reply: absent knowledge is reported absent, never invented.",
  "changeFromV7": "SOURCE FINDER mapped to canonical SOURCE_FINDER; network lookups routed through PEP (V10).",
  "traceEventDetail": "query.answered",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-07",
  "schema": "H07.CapabilityQueryV1",
  "schemaVersion": 1,
  "senders": [
   "CORTEX"
  ],
  "messages": [
   {
    "messageType": "capability.list",
    "kind": "QUERY",
    "recipients": [
     "CAPABILITY_REGISTRY"
    ]
   },
   {
    "messageType": "capability.profile",
    "kind": "QUERY",
    "recipients": [
     "CAPABILITY_REGISTRY"
    ]
   },
   {
    "messageType": "registry.list",
    "kind": "QUERY",
    "recipients": [
     "PROTOCOL_RUNTIME"
    ]
   }
  ],
  "fields": [
   {
    "name": "taskClass",
    "optional": false
   },
   {
    "name": "thingType",
    "optional": true
   },
   {
    "name": "capabilityId",
    "optional": true
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "READ_ONLY",
  "traceEvent": "query.answered",
  "carriers": [
   "P00",
   "P03",
   "P09",
   "P18",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-07-O01",
   "H-07-O02",
   "H-07-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX → CAPABILITY_REGISTRY; PROTOCOL_RUNTIME",
  "preconditions": "none.",
  "receiverAlgorithm": "Return only capabilities that are AVAILABLE (with availability evidence) and permitted, their profiles (effect, data scope, verifier), and the protocol-registry entries that fit. A descriptor alone is not availability.",
  "stateReadWrittenOwner": "reads registry (owner CAPABILITY_REGISTRY; PROTOCOL_RUNTIME owns protocol entries).",
  "awakeBesidesSenderReceiver": "none",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "READ-ONLY: duplicate delivery returns the stored reply for the same correlationId; bounded retry allowed only with an immutable input snapshot.",
  "failureOutcome": "an empty list is a valid reply.",
  "changeFromV7": "PROTOCOL RUNTIME added to the canonical registry as PROTOCOL_RUNTIME (V10 finding N-01).",
  "traceEventDetail": "query.answered",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-08",
  "schema": "H08.ResourcesDecideQueryV1",
  "schemaVersion": 1,
  "senders": [
   "CORTEX"
  ],
  "messages": [
   {
    "messageType": "resources.decide",
    "kind": "QUERY",
    "recipients": [
     "RESOURCE_GOVERNOR"
    ]
   }
  ],
  "fields": [
   {
    "name": "stepClass",
    "optional": false
   },
   {
    "name": "estimatedWorkloadVector",
    "optional": false
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "READ_ONLY",
  "traceEvent": "resources.decided",
  "carriers": [
   "P00",
   "P03",
   "P19",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-08-O01",
   "H-08-O02",
   "H-08-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX → RESOURCE_GOVERNOR",
  "preconditions": "DEVICE_PROFILE available or conservative defaults flagged.",
  "receiverAlgorithm": "Read live RAM, CPU, storage, battery, thermal, network and foreground state; return GO, GO_LIGHT, WAIT, ASK_OWNER or STOP with reasons. A missing or stale reading counts as constrained.",
  "stateReadWrittenOwner": "reads DEVICE_PROFILE; writes a decision record (owner RESOURCE_GOVERNOR).",
  "awakeBesidesSenderReceiver": "DEVICE_PROFILE",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "READ-ONLY: duplicate delivery returns the stored reply for the same correlationId; bounded retry allowed only with an immutable input snapshot.",
  "failureOutcome": "WAIT with reason; never a fabricated GO.",
  "changeFromV7": "RESOURCES mapped to RESOURCE_GOVERNOR.",
  "traceEventDetail": "resources.decided",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-09",
  "schema": "H09.AskOwnerCommandV1",
  "schemaVersion": 1,
  "senders": [
   "CORTEX"
  ],
  "messages": [
   {
    "messageType": "ask.owner",
    "kind": "COMMAND",
    "recipients": [
     "RESPONSE",
     "DIALOGUE"
    ]
   }
  ],
  "fields": [
   {
    "name": "taskId",
    "optional": false
   },
   {
    "name": "questions",
    "array": true,
    "maxSetting": "ask.maxQuestionsPerTurn"
   },
   {
    "name": "options",
    "optional": false,
    "array": true
   },
   {
    "name": "recommendedOption",
    "optional": true
   },
   {
    "name": "reason",
    "optional": false
   }
  ],
  "deadlineClass": "OWNER_WAIT",
  "idempotencyClass": "COMMAND",
  "traceEvent": "owner.asked",
  "carriers": [
   "P00",
   "P01",
   "P03",
   "P17",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-09-O01",
   "H-09-O02",
   "H-09-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX → RESPONSE; DIALOGUE",
  "preconditions": "Question-necessity check passed (context, calculation or a safe reversible step cannot answer it and the answer changes the result).",
  "receiverAlgorithm": "RESPONSE words the question; DIALOGUE stores the pending question bound to task/card/plan version with an expiry (default 24 h, a setting). WORKFLOW holds the task in NEEDS_CLARIFICATION. An expired question is asked again once, then the task is BLOCKED with the reason. **Answer path (V10.2, ENGINEERING_DEFAULT):** the owner’s answer arrives as an ordinary H-01 input; INTAKE checks DIALOGUE for an open question bound to that task, stamps the envelope with `answersQuestionId`, and the task re-enters CYPHER through H-03 so the answer is read with the question; an answer that matches no open question is ordinary new input.",
  "stateReadWrittenOwner": "writes PendingQuestion (owner DIALOGUE); requests NEEDS_CLARIFICATION (WORKFLOW commits).",
  "awakeBesidesSenderReceiver": "RESPONSE, DIALOGUE, WORKFLOW",
  "deadlineDetail": "OWNER-WAIT: the card/question carries its own expiry (owner pending items default 24 h, a setting, not law); wall time is for display only.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "expiry -> asked once more, then BLOCKED.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "owner.asked",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-10",
  "schema": "H10.JudgmentAnnotateQueryV1",
  "schemaVersion": 1,
  "senders": [
   "CORTEX"
  ],
  "messages": [
   {
    "messageType": "judgment.annotate",
    "kind": "QUERY",
    "recipients": [
     "JUDGMENT"
    ]
   }
  ],
  "fields": [
   {
    "name": "planId",
    "optional": false
   },
   {
    "name": "planVersion",
    "optional": false
   },
   {
    "name": "planHash",
    "optional": false
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "READ_ONLY",
  "traceEvent": "judgment.annotated",
  "carriers": [
   "P00",
   "P03",
   "P12",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-10-O01",
   "H-10-O02",
   "H-10-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX → JUDGMENT",
  "preconditions": "A plan exists.",
  "receiverAlgorithm": "J0-J5 return, per step, a chance range or \"uncalibrated\", the basis and the one most important risk. Advice only: it grants nothing and cannot lower a risk floor.",
  "stateReadWrittenOwner": "reads plan, PREDICTION_JOURNAL; writes none.",
  "awakeBesidesSenderReceiver": "PREDICTION_JOURNAL",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "READ-ONLY: duplicate delivery returns the stored reply for the same correlationId; bounded retry allowed only with an immutable input snapshot.",
  "failureOutcome": "no history -> no number (uncalibrated).",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "judgment.annotated",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-11",
  "schema": "H11.AttachPlanCommandV1",
  "schemaVersion": 1,
  "senders": [
   "CORTEX"
  ],
  "messages": [
   {
    "messageType": "task.attachPlan",
    "kind": "COMMAND",
    "recipients": [
     "WORKFLOW"
    ]
   }
  ],
  "fields": [
   {
    "name": "taskId",
    "optional": false
   },
   {
    "name": "planId",
    "optional": false
   },
   {
    "name": "planVersion",
    "optional": false
   },
   {
    "name": "planHash",
    "optional": false
   },
   {
    "name": "expectedWorkflowVersion",
    "optional": false
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "COMMAND",
  "traceEvent": "workflow.planAttached",
  "carriers": [
   "P00",
   "P03",
   "P06",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-11-O01",
   "H-11-O02",
   "H-11-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX → WORKFLOW",
  "preconditions": "Plan passed CORTEX self-checks; expectedWorkflowVersion equals current (CAS).",
  "receiverAlgorithm": "WORKFLOW stores the plan version on the task; a new version voids earlier approvals and grants (WARDEN is told through H-25 and revokes); it commits PLANNING->AWAITING_APPROVAL or READY_TO_EXECUTE only along an edge present in workflowTransitions.v2.",
  "stateReadWrittenOwner": "writes plan reference and state (owner WORKFLOW).",
  "awakeBesidesSenderReceiver": "none",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "stale expected version -> REFUSED_STALE_VERSION.",
  "changeFromV7": "Edges now only from workflowTransitions.v2 (V10).",
  "traceEventDetail": "workflow.planAttached",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-12",
  "schema": "H12.CouncilReviewCommandV2",
  "schemaVersion": 2,
  "senders": [
   "CORTEX"
  ],
  "messages": [
   {
    "messageType": "council.review",
    "kind": "COMMAND",
    "recipients": [
     "COUNCIL"
    ]
   }
  ],
  "fields": [
   {
    "name": "mode",
    "enum": [
     "PLAN",
     "POST_RESULT"
    ]
   },
   {
    "name": "councilBrief",
    "optional": false,
    "nested": true,
    "recordType": "CouncilBrief",
    "properties": [
     {
      "name": "objective"
     },
     {
      "name": "plan"
     },
     {
      "name": "planHash"
     },
     {
      "name": "revision"
     },
     {
      "name": "importance"
     },
     {
      "name": "confirmedMusts",
      "array": true
     },
     {
      "name": "rawRequestRef"
     },
     {
      "name": "declaredOutputs",
      "array": true
     },
     {
      "name": "capabilityProfiles",
      "array": true
     },
     {
      "name": "evidenceRefs",
      "array": true
     },
     {
      "name": "addresses",
      "array": true
     },
     {
      "name": "requiredExtraChecks",
      "array": true
     }
    ]
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "COMMAND",
  "traceEvent": "council.dossier",
  "carriers": [
   "P00",
   "P03",
   "P04",
   "P05",
   "P09",
   "P12",
   "P13",
   "P19",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-12-O01",
   "H-12-O02",
   "H-12-O03",
   "H-12-O04",
   "H-12-O05",
   "H-12-O06"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX → COUNCIL",
  "preconditions": "planHash equals hash of the plan inside; invocation tier says Council is invoked (see Council section 6.4); once invoked, all nine seats are required.",
  "receiverAlgorithm": "The Convener validates and freezes the brief, runs the ten hard rules (the first broken rule fixes the verdict REJECT and names the rule; the nine seats still run), runs the tier-1 flat check, projects a slice for EACH of the nine seats, schedules the nine seats serially or in parallel from the measured profile, collects nine fresh typed SeatReports, merges findings by signature, applies the verdict function, manages holds and writes the Dossier and DossierExt. requiredExtraChecks may add checks; no field may remove or skip a seat.",
  "stateReadWrittenOwner": "reads brief; writes Dossier/DossierExt (owner COUNCIL); reads WORKFLOW state without changing it.",
  "awakeBesidesSenderReceiver": "RELATION, KNOWLEDGE_LIBRARY, MEMORY (read), CAPABILITY_REGISTRY (no adapter called), QUANT, RESOURCE_GOVERNOR, TRACE, WORKFLOW (read). Asleep: WARDEN, ASSURANCE, GENESIS, CORTEX_WILL, SOURCE_KEEPER, adapters, device.",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "any seat NOT_RUN/CANNOT_CHECK/timeout -> Council result INCOMPLETE: verdict INCONCLUSIVE (HOLD_FOR_EVIDENCE when tier is HIGH/CRITICAL or effect floor >=3). Never a pass.",
  "changeFromV7": "SUPERSEDED (D-19, V8 audit VIBE-F01): historical row said the Convener \"selects seats\". V10: all nine seats, every invocation.",
  "traceEventDetail": "council.dossier",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-13",
  "schema": "H13.SeatReadQueryV1",
  "schemaVersion": 1,
  "senders": [
   "COUNCIL"
  ],
  "messages": [
   {
    "messageType": "council.seatRead",
    "kind": "QUERY",
    "recipients": [
     "RELATION",
     "MEMORY",
     "KNOWLEDGE_LIBRARY",
     "CAPABILITY_REGISTRY",
     "QUANT"
    ]
   }
  ],
  "fields": [
   {
    "name": "seat",
    "optional": false
   },
   {
    "name": "queryKind",
    "optional": false
   },
   {
    "name": "pattern",
    "optional": false
   },
   {
    "name": "scope",
    "optional": false
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "READ_ONLY",
  "traceEvent": "council.seatQuery",
  "carriers": [
   "P00",
   "P04",
   "P05",
   "P09",
   "P12",
   "P13",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-13-O01",
   "H-13-O02",
   "H-13-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "COUNCIL → RELATION; MEMORY; KNOWLEDGE_LIBRARY; CAPABILITY_REGISTRY; QUANT",
  "preconditions": "Seat is running inside a convened review; scope inside the owner's current instruction.",
  "receiverAlgorithm": "Read-only answers. MEMORY answers only inside the consented scope. No adapter is called; capability dry-run validators are pure.",
  "stateReadWrittenOwner": "reads stores; writes none.",
  "awakeBesidesSenderReceiver": "none",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "READ-ONLY: duplicate delivery returns the stored reply for the same correlationId; bounded retry allowed only with an immutable input snapshot.",
  "failureOutcome": "the seat records CANNOT_CHECK for that part (the report is then not finding-free).",
  "changeFromV7": "Added: CANNOT_CHECK makes the SeatReport non-finding-free (D-19).",
  "traceEventDetail": "council.seatQuery",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-14",
  "schema": "H14.CouncilDossierReplyV2",
  "schemaVersion": 2,
  "senders": [
   "COUNCIL"
  ],
  "messages": [
   {
    "messageType": "council.dossier",
    "kind": "REPLY",
    "recipients": [
     "CORTEX",
     "WARDEN"
    ]
   }
  ],
  "fields": [
   {
    "name": "dossier",
    "optional": false,
    "recordType": "Dossier",
    "nested": true
   },
   {
    "name": "dossierExt",
    "optional": false,
    "nested": true,
    "recordType": "DossierExt",
    "properties": [
     {
      "name": "seatReports",
      "array": true,
      "exactLength": 9,
      "itemType": "object"
     },
     {
      "name": "holds",
      "array": true
     },
     {
      "name": "dissent",
      "array": true
     },
     {
      "name": "independenceLabels"
     },
     {
      "name": "ranConcurrently",
      "valueType": "boolean"
     },
     {
      "name": "completeness",
      "enum": [
       "COMPLETE",
       "INCOMPLETE"
      ]
     }
    ]
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "REPLY",
  "traceEvent": "council.dossierReceived",
  "carriers": [
   "P00",
   "P03",
   "P13",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-14-O01",
   "H-14-O02",
   "H-14-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "COUNCIL → CORTEX (WARDEN for H-51)",
  "preconditions": "Binds to the correlationId of H-12/H-15/H-41/H-43/H-51; the recipient is the sender of the request (CORTEX, or WARDEN for H-51).",
  "receiverAlgorithm": "CORTEX's challenge handler answers EVERY finding (accept, reject with evidence, or investigate). A finding with no answer blocks READY_TO_EXECUTE. CORTEX cannot treat an INCOMPLETE dossier as clearance. For H-51 the receiver is WARDEN, which records the dossier as evidence for its clearance decision and never treats INCOMPLETE as clearance.",
  "stateReadWrittenOwner": "writes FindingAnswers (owner CORTEX).",
  "awakeBesidesSenderReceiver": "none",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "REPLY: binds to the correlationId of its request; a duplicate reply is ignored after the first is stored; a reply with no open request is rejected and traced.",
  "failureOutcome": "unanswered finding blocks the plan; INCOMPLETE dossier blocks any step whose gate requires Council.",
  "changeFromV7": "completeness field added (V10).",
  "traceEventDetail": "council.dossierReceived",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-15",
  "schema": "H15.CouncilRereviewCommandV2",
  "schemaVersion": 2,
  "senders": [
   "CORTEX"
  ],
  "messages": [
   {
    "messageType": "council.rereview",
    "kind": "COMMAND",
    "recipients": [
     "COUNCIL"
    ]
   }
  ],
  "fields": [
   {
    "name": "revisedPlan",
    "optional": false
   },
   {
    "name": "newPlanHash",
    "optional": false
   },
   {
    "name": "revision",
    "optional": false
   },
   {
    "name": "addresses",
    "optional": false,
    "array": true
   },
   {
    "name": "priorDossierRef",
    "optional": false,
    "note": "context only"
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "COMMAND",
  "traceEvent": "council.dossier",
  "carriers": [
   "P00",
   "P03",
   "P13",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-15-O01",
   "H-15-O02",
   "H-15-O03",
   "H-15-O04"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX → COUNCIL",
  "preconditions": "newPlanHash differs from every earlier version; structural hash differs; every address is an open finding.",
  "receiverAlgorithm": "The Convener first runs its procedural checks (same-plan refusal, open-finding check, convenient-pass detector, persistent-signature memory, revision counter), then runs ALL NINE seats afresh against the new immutable plan hash. Prior reports are passed as context only and never substitute for a fresh report. The third attempt (council.maxRevisions 2) returns ESCALATE_TO_OWNER.",
  "stateReadWrittenOwner": "as H-12.",
  "awakeBesidesSenderReceiver": "as H-12",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "ESCALATE_TO_OWNER after 2 revisions; REFUSED_SAME_PLAN for an unchanged structure.",
  "changeFromV7": "SUPERSEDED (D-19, VIBE-F01): historical row re-ran \"only seats whose slice changed or whose finding was open\" and PURPOSE always. V10: all nine, fresh.",
  "traceEventDetail": "council.dossier",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-16",
  "schema": "H16.EscalateOwnerCommandV1",
  "schemaVersion": 1,
  "senders": [
   "CORTEX"
  ],
  "messages": [
   {
    "messageType": "escalate.owner",
    "kind": "COMMAND",
    "recipients": [
     "RESPONSE",
     "DIALOGUE"
    ]
   }
  ],
  "fields": [
   {
    "name": "taskId",
    "optional": false
   },
   {
    "name": "verdict",
    "optional": false
   },
   {
    "name": "findings",
    "optional": false,
    "array": true
   },
   {
    "name": "choices",
    "optional": false,
    "array": true
   }
  ],
  "deadlineClass": "OWNER_WAIT",
  "idempotencyClass": "COMMAND",
  "traceEvent": "owner.escalated",
  "carriers": [
   "P00",
   "P01",
   "P03",
   "P17",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-16-O01",
   "H-16-O02",
   "H-16-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX → RESPONSE; DIALOGUE",
  "preconditions": "verdict is ESCALATE_TO_OWNER or a hold expired.",
  "receiverAlgorithm": "RESPONSE words the findings in plain words; DIALOGUE stores the pending decision; the owner's answer becomes an owner-decision record (R1 or R2 class) and is the only thing that releases the item.",
  "stateReadWrittenOwner": "writes PendingDecision (owner DIALOGUE).",
  "awakeBesidesSenderReceiver": "RESPONSE, DIALOGUE",
  "deadlineDetail": "OWNER-WAIT: the card/question carries its own expiry (owner pending items default 24 h, a setting, not law); wall time is for display only.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "none beyond expiry rules.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "owner.escalated",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-17",
  "schema": "H17.ApprovalRequestCommandV2",
  "schemaVersion": 2,
  "senders": [
   "CORTEX"
  ],
  "messages": [
   {
    "messageType": "approval.request",
    "kind": "COMMAND",
    "recipients": [
     "WARDEN"
    ]
   }
  ],
  "fields": [
   {
    "name": "approvalCard",
    "optional": false,
    "nested": true
   }
  ],
  "deadlineClass": "OWNER_WAIT",
  "idempotencyClass": "COMMAND",
  "traceEvent": "approval.requested",
  "carriers": [
   "P00",
   "P01",
   "P03",
   "P07",
   "P20",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-17-O01",
   "H-17-O02",
   "H-17-O03",
   "H-17-O04"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX → WARDEN",
  "preconditions": "Plan version current; card content derived from the exact step arguments.",
  "receiverAlgorithm": "WARDEN creates an approvalId and a fresh unpredictable one-use challenge (>=128-bit CSPRNG) bound to card hash, argsHash, plan version, task/step, expiry, boot/session epoch, device assurance and revocation epoch; the host UI (OWNER_APPROVAL_UI) shows the actual action. The short visible code is an association aid only, not authentication.",
  "stateReadWrittenOwner": "writes ApprovalRecord (owner WARDEN); requests AWAITING_OWNER_APPROVAL (WORKFLOW commits).",
  "awakeBesidesSenderReceiver": "OWNER_APPROVAL_UI",
  "deadlineDetail": "OWNER-WAIT: the card/question carries its own expiry (owner pending items default 24 h, a setting, not law); wall time is for display only.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "card expires -> AWAITING_OWNER_APPROVAL ends in BLOCKED; plan/args change voids the card.",
  "changeFromV7": "V8 section 9.4 replaces the V7 six-character nonce (SUPERSEDED).",
  "traceEventDetail": "approval.requested",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-18",
  "schema": "H18.OwnerDecisionEventV2",
  "schemaVersion": 2,
  "senders": [
   "OWNER_APPROVAL_UI"
  ],
  "messages": [
   {
    "messageType": "owner.approved",
    "kind": "EVENT",
    "recipients": [
     "WARDEN"
    ]
   },
   {
    "messageType": "owner.declined",
    "kind": "EVENT",
    "recipients": [
     "WARDEN"
    ]
   }
  ],
  "fields": [
   {
    "name": "approvalId",
    "optional": false
   },
   {
    "name": "challengeResponse",
    "optional": false
   },
   {
    "name": "cardHash",
    "optional": false
   },
   {
    "name": "assuranceLevelUsed",
    "optional": false
   },
   {
    "name": "sessionId",
    "optional": false
   },
   {
    "name": "decidedAt",
    "optional": false,
    "stamp": true
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "EVENT",
  "traceEvent": "approval.decided",
  "carriers": [
   "P00",
   "P01",
   "P07",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-18-O01",
   "H-18-O02",
   "H-18-O03",
   "H-18-O04",
   "H-18-O05"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "OWNER_APPROVAL_UI → WARDEN",
  "preconditions": "Event originates from the authenticated host UI, not from chat text.",
  "receiverAlgorithm": "WARDEN verifies the challenge response, card hash, session, expiry, plan/args unchanged, revocation epoch and the actual assurance level; stores only a hash of the token and marks it consumable once. A free-form \"yes\" in chat is not approval unless the authenticated host event binds to exactly one active card.",
  "stateReadWrittenOwner": "updates ApprovalRecord (owner WARDEN).",
  "awakeBesidesSenderReceiver": "none",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "EVENT: at-least-once; receivers deduplicate by messageId; an event never authorizes anything.",
  "failureOutcome": "forged, replayed, expired or mismatched -> denied, traced, rate-limited.",
  "changeFromV7": "Sender is the host approval port OWNER_APPROVAL_UI, not the raw OWNER (V10 alias resolution).",
  "traceEventDetail": "approval.decided",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-19",
  "schema": "H19.ProtocolRunCommandV1",
  "schemaVersion": 1,
  "senders": [
   "CORTEX"
  ],
  "messages": [
   {
    "messageType": "protocol.run",
    "kind": "COMMAND",
    "recipients": [
     "PROTOCOL_RUNTIME"
    ]
   }
  ],
  "fields": [
   {
    "name": "taskId",
    "optional": false
   },
   {
    "name": "stepId",
    "optional": false
   },
   {
    "name": "protocolId",
    "optional": false
   },
   {
    "name": "boundArgs",
    "optional": false
   },
   {
    "name": "operationId",
    "optional": false
   }
  ],
  "deadlineClass": "EFFECT",
  "idempotencyClass": "EFFECT",
  "traceEvent": "protocol.runStarted",
  "carriers": [
   "P00",
   "P03",
   "P18",
   "P19",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-19-O01",
   "H-19-O02",
   "H-19-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX → PROTOCOL_RUNTIME",
  "preconditions": "Plan attached and READY_TO_EXECUTE; protocol exists in the executable registry (never a Library item).",
  "receiverAlgorithm": "The runtime binds arguments, pre-checks, then performs H-20 (grant) and H-21 (dispatch), and reports H-24. When the protocol declares a verification step, H-24 names the required verification and CORTEX (not the runtime) sends H-26, because CORTEX is the only allowed sender of H-26. The runtime never calls ASSURANCE or an adapter itself.",
  "stateReadWrittenOwner": "writes run record (owner PROTOCOL_RUNTIME).",
  "awakeBesidesSenderReceiver": "RESOURCE_GOVERNOR (budget)",
  "deadlineDetail": "EFFECT: deadline comes from the step budget and Resource Governor; expiry before dispatch means the step is not sent.",
  "idempotencyRetryRule": "EFFECT: one operationId per semantic effect; NEVER auto-retried; a lost reply is OUTCOME_UNKNOWN and goes to reconciliation (H-32), not to a retry.",
  "failureOutcome": "typed FAILED with reason; unknown protocol -> refused.",
  "changeFromV7": "PROTOCOL RUNTIME made a canonical participant.",
  "traceEventDetail": "protocol.runStarted",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-20",
  "schema": "H20.GrantIssueCommandV1",
  "schemaVersion": 1,
  "senders": [
   "PROTOCOL_RUNTIME"
  ],
  "messages": [
   {
    "messageType": "grant.issue",
    "kind": "COMMAND",
    "recipients": [
     "WARDEN"
    ]
   }
  ],
  "fields": [
   {
    "name": "stepId",
    "optional": false
   },
   {
    "name": "planVersion",
    "optional": false
   },
   {
    "name": "workflowId",
    "optional": false
   },
   {
    "name": "argsHash",
    "optional": false
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "COMMAND",
  "traceEvent": "grant.issued",
  "carriers": [
   "P00",
   "P07",
   "P13",
   "P18",
   "P19",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-20-O01",
   "H-20-O02",
   "H-20-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "PROTOCOL_RUNTIME → WARDEN",
  "preconditions": "Step authorized for dispatch consideration.",
  "receiverAlgorithm": "WARDEN canonicalises arguments, checks Charter lane, data scope, revocation epoch, fault latch, Council evidence where required (nine-seat complete) and budget, then issues a signed grant. Grant lifetimes (V7 defaults: 24 h reads/compute; 5 minutes and one use otherwise) are engineering defaults, not owner law.",
  "stateReadWrittenOwner": "writes Grant (owner WARDEN).",
  "awakeBesidesSenderReceiver": "RESOURCE_GOVERNOR; stored Council verdict",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "PERMISSION_DENIED naming the denying gate step.",
  "changeFromV7": "Council requirement now means COMPLETE nine-seat evidence.",
  "traceEventDetail": "grant.issued",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-21",
  "schema": "H21.DispatchCommandV2",
  "schemaVersion": 2,
  "senders": [
   "PROTOCOL_RUNTIME"
  ],
  "messages": [
   {
    "messageType": "dispatch",
    "kind": "COMMAND",
    "recipients": [
     "WARDEN"
    ]
   }
  ],
  "fields": [
   {
    "name": "dispatchEnvelope",
    "optional": false,
    "nested": true
   }
  ],
  "deadlineClass": "EFFECT",
  "idempotencyClass": "EFFECT",
  "traceEvent": "gate.step.*",
  "carriers": [
   "P00",
   "P06",
   "P07",
   "P18",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-21-O01",
   "H-21-O02",
   "H-21-O03",
   "H-21-O04"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "PROTOCOL_RUNTIME → WARDEN",
  "preconditions": "Valid grant; fencing epoch current.",
  "receiverAlgorithm": "WARDEN runs the twelve-step PEP gate of section 9.3 (1 validate message/schema/capability/args hash; 2 plan version; 3 operationId/idempotency/deadline/budget; 4 Charter lane; 5 data scope/egress/platform permission; 6 protected rules, cancellation, revocation and latch epoch; 7 complete nine-seat Council evidence where required; 8 approval grant binding; 9 Resource Governor; 10 durable intent and security event BEFORE effect; 11 recheck revocation/cancel/fencing; 12 dispatch once, record receipt and typed outcome). Only WARDEN holds the adapter registry.",
  "stateReadWrittenOwner": "reads grant/approval; writes intent and outcome through H-22.",
  "awakeBesidesSenderReceiver": "WORKFLOW, TRACE",
  "deadlineDetail": "EFFECT: deadline comes from the step budget and Resource Governor; expiry before dispatch means the step is not sent.",
  "idempotencyRetryRule": "EFFECT: one operationId per semantic effect; NEVER auto-retried; a lost reply is OUTCOME_UNKNOWN and goes to reconciliation (H-32), not to a retry.",
  "failureOutcome": "PERMISSION_DENIED at the named step; OUTCOME_UNKNOWN if the reply is lost after step 12.",
  "changeFromV7": "CORRECTED (VIBE-F01): historical row said the adapter is called at \"step 10\"; V10 places durable intent at step 10 and adapter dispatch at step 12.",
  "traceEventDetail": "gate.step.*",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-22",
  "schema": "H22.StepRecordCommandV2",
  "schemaVersion": 2,
  "senders": [
   "WARDEN"
  ],
  "messages": [
   {
    "messageType": "step.writeAhead",
    "kind": "COMMAND",
    "recipients": [
     "WORKFLOW"
    ]
   },
   {
    "messageType": "step.outcome",
    "kind": "COMMAND",
    "recipients": [
     "WORKFLOW"
    ]
   }
  ],
  "fields": [
   {
    "name": "stepId",
    "optional": false
   },
   {
    "name": "operationId",
    "optional": false
   },
   {
    "name": "fencingEpoch",
    "optional": false
   },
   {
    "name": "phase",
    "enum": [
     "INTENT",
     "OUTCOME"
    ]
   },
   {
    "name": "intent",
    "optional": true
   },
   {
    "name": "outcome",
    "enum": [
     "SUCCESS",
     "FAILURE",
     "UNKNOWN"
    ],
    "requiredWhen": {
     "field": "phase",
     "equals": "OUTCOME"
    },
    "optional": true
   },
   {
    "name": "receiptRef",
    "optional": true
   }
  ],
  "deadlineClass": "EFFECT",
  "idempotencyClass": "EFFECT",
  "traceEvent": "step.intent / step.outcome",
  "carriers": [
   "P00",
   "P06",
   "P07",
   "P08",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-22-O01",
   "H-22-O02",
   "H-22-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "WARDEN → WORKFLOW",
  "preconditions": "INTENT is sent at PEP gate step 10 before any effect; OUTCOME after gate step 12.",
  "receiverAlgorithm": "WORKFLOW records intent BEFORE the effect and the outcome after it; legal moves only; compare-and-swap on workflow version; stale fencing epoch is refused and the effect is not sent. Lost reply is recorded as UNKNOWN, never reset to pending.",
  "stateReadWrittenOwner": "writes Step record (owner WORKFLOW).",
  "awakeBesidesSenderReceiver": "TRACE, WRITE_AHEAD_JOURNAL",
  "deadlineDetail": "EFFECT: deadline comes from the step budget and Resource Governor; expiry before dispatch means the step is not sent.",
  "idempotencyRetryRule": "EFFECT: one operationId per semantic effect; NEVER auto-retried; a lost reply is OUTCOME_UNKNOWN and goes to reconciliation (H-32), not to a retry.",
  "failureOutcome": "REFUSED if the epoch is stale (effect not sent); append failure holds the effect.",
  "changeFromV7": "CORRECTED (VIBE-F01): gate step references renumbered to section 9.3 (intent step 10, outcome after step 12); historical text said steps 8 and 12.",
  "traceEventDetail": "step.intent / step.outcome",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-23",
  "schema": "H23.CapabilityInvokeCommandV1",
  "schemaVersion": 1,
  "senders": [
   "WARDEN"
  ],
  "messages": [
   {
    "messageType": "capability.invoke",
    "kind": "COMMAND",
    "recipients": [
     "CAPABILITY_ADAPTER"
    ]
   }
  ],
  "fields": [
   {
    "name": "capabilityId",
    "optional": false
   },
   {
    "name": "version",
    "optional": false
   },
   {
    "name": "args",
    "optional": false
   },
   {
    "name": "operationId",
    "optional": false
   }
  ],
  "deadlineClass": "EFFECT",
  "idempotencyClass": "EFFECT",
  "traceEvent": "adapter.invoked",
  "carriers": [
   "P00",
   "P07",
   "P09",
   "P20",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-23-O01",
   "H-23-O02",
   "H-23-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "WARDEN → CAPABILITY_ADAPTER",
  "preconditions": "PEP gate steps 1-11 passed.",
  "receiverAlgorithm": "The real adapter runs once and returns an output reference. It performs no authorization of its own and must not be reachable except through WARDEN.",
  "stateReadWrittenOwner": "effect on device/app (owner CAPABILITY_ADAPTER); no Brain state.",
  "awakeBesidesSenderReceiver": "device/platform",
  "deadlineDetail": "EFFECT: deadline comes from the step budget and Resource Governor; expiry before dispatch means the step is not sent.",
  "idempotencyRetryRule": "EFFECT: one operationId per semantic effect; NEVER auto-retried; a lost reply is OUTCOME_UNKNOWN and goes to reconciliation (H-32), not to a retry.",
  "failureOutcome": "no reply -> step UNKNOWN -> OUTCOME_UNKNOWN; adapter-declared error is FAILURE_EVIDENCED only with the adapter's typed error.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "adapter.invoked",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-24",
  "schema": "H24.ProtocolResultReplyV1",
  "schemaVersion": 1,
  "senders": [
   "PROTOCOL_RUNTIME"
  ],
  "messages": [
   {
    "messageType": "protocol.result",
    "kind": "REPLY",
    "recipients": [
     "CORTEX"
    ]
   }
  ],
  "fields": [
   {
    "name": "runRecord",
    "optional": false,
    "nested": true
   },
   {
    "name": "outputRef",
    "optional": false
   },
   {
    "name": "outcome",
    "optional": false
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "REPLY",
  "traceEvent": "protocol.result",
  "carriers": [
   "P00",
   "P03",
   "P06",
   "P18",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-24-O01",
   "H-24-O02"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "PROTOCOL_RUNTIME → CORTEX",
  "preconditions": "Binds to the H-19 correlation.",
  "receiverAlgorithm": "CORTEX's controller updates its plan view and continues, recovers or stops. A result is never promoted to verified here; only ASSURANCE can do that.",
  "stateReadWrittenOwner": "updates plan view (owner CORTEX).",
  "awakeBesidesSenderReceiver": "WORKFLOW",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "REPLY: binds to the correlationId of its request; a duplicate reply is ignored after the first is stored; a reply with no open request is rejected and traced.",
  "failureOutcome": "none.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "protocol.result",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-25",
  "schema": "H25.WorkflowStateChangedEventV1",
  "schemaVersion": 1,
  "senders": [
   "WORKFLOW"
  ],
  "messages": [
   {
    "messageType": "workflow.stateChanged",
    "kind": "EVENT",
    "recipients": [
     "CORTEX",
     "RESPONSE",
     "PROJECT_GRAPH",
     "ACTIVITY_VIEW",
     "WARDEN"
    ]
   }
  ],
  "fields": [
   {
    "name": "taskId",
    "optional": false
   },
   {
    "name": "from",
    "optional": false
   },
   {
    "name": "to",
    "optional": false
   },
   {
    "name": "reasonCode",
    "optional": false
   },
   {
    "name": "workflowVersion",
    "optional": false
   },
   {
    "name": "at",
    "optional": false,
    "stamp": true
   }
  ],
  "deadlineClass": "EVENT",
  "idempotencyClass": "EVENT",
  "traceEvent": "workflow.stateChanged",
  "carriers": [
   "P00",
   "P03",
   "P06",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-25-O01",
   "H-25-O02",
   "H-25-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "WORKFLOW → CORTEX; RESPONSE; PROJECT_GRAPH; ACTIVITY_VIEW; WARDEN",
  "preconditions": "A committed transition.",
  "receiverAlgorithm": "The exact typed recipient set listed here (no wildcard): CORTEX (reconciliation; it delivers to its internal module CORTEX_WILL itself), RESPONSE, PROJECT_GRAPH (derived read model), ACTIVITY_VIEW (owner activity read model), WARDEN (revocation on plan-version change). Nobody acts on the event itself; any action goes through the owner of the relevant state.",
  "stateReadWrittenOwner": "writes none (events only).",
  "awakeBesidesSenderReceiver": "none",
  "deadlineDetail": "EVENT: no reply deadline; delivery is at-least-once, receivers deduplicate by messageId.",
  "idempotencyRetryRule": "EVENT: at-least-once; receivers deduplicate by messageId; an event never authorizes anything.",
  "failureOutcome": "delivery failure to a subscriber is traced; it never blocks the commit.",
  "changeFromV7": "CORRECTED (VIBE-F03): wildcard SUBSCRIBERS replaced by an exact typed recipient set; ACTIVITY_VIEW and PROJECT_GRAPH are DERIVED_VIEW participants (V10).",
  "traceEventDetail": "workflow.stateChanged",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-26",
  "schema": "H26.AssuranceVerifyCommandV1",
  "schemaVersion": 1,
  "senders": [
   "CORTEX"
  ],
  "messages": [
   {
    "messageType": "assurance.verify",
    "kind": "COMMAND",
    "recipients": [
     "ASSURANCE"
    ]
   }
  ],
  "fields": [
   {
    "name": "taskId",
    "optional": false
   },
   {
    "name": "stepId",
    "optional": false
   },
   {
    "name": "acceptanceCriteria",
    "optional": false,
    "array": true
   },
   {
    "name": "musts",
    "optional": false,
    "array": true
   },
   {
    "name": "evidenceRefs",
    "optional": false,
    "array": true
   },
   {
    "name": "tier",
    "optional": false
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "READ_ONLY",
  "traceEvent": "assurance.result",
  "carriers": [
   "P00",
   "P03",
   "P04",
   "P09",
   "P12",
   "P14",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-26-O01",
   "H-26-O02",
   "H-26-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX → ASSURANCE",
  "preconditions": "Criteria were fixed before execution; they cannot change after a failure.",
  "receiverAlgorithm": "ASSURANCE derives its checks from the tier, runs them (via H-27), and returns an AssuranceResult with method, evidence, independence level I0-I4, limits and outcome. If no verifier of the required independence exists: INCONCLUSIVE or COMPLETED_UNVERIFIED.",
  "stateReadWrittenOwner": "writes AssuranceResult (owner ASSURANCE).",
  "awakeBesidesSenderReceiver": "TOOL_VERIFIERS, QUANT, RELATION",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "READ-ONLY: duplicate delivery returns the stored reply for the same correlationId; bounded retry allowed only with an immutable input snapshot.",
  "failureOutcome": "INCONCLUSIVE when a check cannot run.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "assurance.result",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-27",
  "schema": "H27.CapabilityVerifyQueryV1",
  "schemaVersion": 1,
  "senders": [
   "ASSURANCE"
  ],
  "messages": [
   {
    "messageType": "capability.verify",
    "kind": "QUERY",
    "recipients": [
     "TOOL_VERIFIERS"
    ]
   }
  ],
  "fields": [
   {
    "name": "stepId",
    "optional": false
   },
   {
    "name": "outputRef",
    "optional": false
   },
   {
    "name": "verifierId",
    "optional": false
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "READ_ONLY",
  "traceEvent": "verifier.run",
  "carriers": [
   "P00",
   "P09",
   "P14",
   "P20",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-27-O01",
   "H-27-O02",
   "H-27-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "ASSURANCE → TOOL_VERIFIERS",
  "preconditions": "Output reference exists.",
  "receiverAlgorithm": "The verifier reads back real state (second algorithm, re-read and hash, re-read screen, run tests); it never trusts the tool's own \"ok\". A verifier that reads device or app state is a READ_ONLY dispatch through WARDEN (data-scope permission applies); a pure recompute on stored artifacts is LOCAL_COMPUTE.",
  "stateReadWrittenOwner": "reads; writes none.",
  "awakeBesidesSenderReceiver": "device (through WARDEN)",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "READ-ONLY: duplicate delivery returns the stored reply for the same correlationId; bounded retry allowed only with an immutable input snapshot.",
  "failureOutcome": "CANNOT_CHECK.",
  "changeFromV7": "Device reads routed through WARDEN (V10 finding N-05).",
  "traceEventDetail": "verifier.run",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-28",
  "schema": "H28.AssuranceResultReplyV1",
  "schemaVersion": 1,
  "senders": [
   "ASSURANCE"
  ],
  "messages": [
   {
    "messageType": "assurance.result",
    "kind": "REPLY",
    "recipients": [
     "CORTEX"
    ]
   }
  ],
  "fields": [
   {
    "name": "assuranceResult",
    "optional": false,
    "recordType": "AssuranceResult",
    "nested": true
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "REPLY",
  "traceEvent": "assurance.received",
  "carriers": [
   "P00",
   "P03",
   "P14",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-28-O01",
   "H-28-O02"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "ASSURANCE → CORTEX",
  "preconditions": "Binds to H-26 correlation.",
  "receiverAlgorithm": "CORTEX records the result, writes outcome words and decides the next step. It cannot turn FAIL or INCONCLUSIVE into PASS.",
  "stateReadWrittenOwner": "records (owner CORTEX).",
  "awakeBesidesSenderReceiver": "none",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "REPLY: binds to the correlationId of its request; a duplicate reply is ignored after the first is stored; a reply with no open request is rejected and traced.",
  "failureOutcome": "none.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "assurance.received",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-29",
  "schema": "H29.AssuranceFaultEventV1",
  "schemaVersion": 1,
  "senders": [
   "ASSURANCE"
  ],
  "messages": [
   {
    "messageType": "assurance.fault",
    "kind": "EVENT",
    "recipients": [
     "WARDEN"
    ]
   }
  ],
  "fields": [
   {
    "name": "resultId",
    "optional": false
   },
   {
    "name": "capabilityId",
    "optional": false
   },
   {
    "name": "targetClass",
    "optional": false
   },
   {
    "name": "effectClass",
    "optional": false
   },
   {
    "name": "evidenceRefs",
    "optional": false
   }
  ],
  "deadlineClass": "EVENT",
  "idempotencyClass": "EVENT",
  "traceEvent": "latch.evaluated",
  "carriers": [
   "P00",
   "P07",
   "P08",
   "P14",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-29-O01",
   "H-29-O02",
   "H-29-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "ASSURANCE → WARDEN",
  "preconditions": "A failed or inconclusive HIGH/CRITICAL verification.",
  "receiverAlgorithm": "WARDEN's monitoring protocol decides whether to set a durable fault latch; the event is a report, not an order. WARDEN fails closed.",
  "stateReadWrittenOwner": "writes latch (owner WARDEN).",
  "awakeBesidesSenderReceiver": "TRACE",
  "deadlineDetail": "EVENT: no reply deadline; delivery is at-least-once, receivers deduplicate by messageId.",
  "idempotencyRetryRule": "EVENT: at-least-once; receivers deduplicate by messageId; an event never authorizes anything.",
  "failureOutcome": "latch failure fails closed (effects hold).",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "latch.evaluated",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-30",
  "schema": "H30.TaskBlockCommandV1",
  "schemaVersion": 1,
  "senders": [
   "WARDEN"
  ],
  "messages": [
   {
    "messageType": "task.block",
    "kind": "COMMAND",
    "recipients": [
     "WORKFLOW"
    ]
   },
   {
    "messageType": "latch.set",
    "kind": "EVENT",
    "recipients": [
     "CORTEX"
    ]
   }
  ],
  "fields": [
   {
    "name": "latchId",
    "optional": false
   },
   {
    "name": "scope",
    "optional": false
   },
   {
    "name": "reason",
    "optional": false
   },
   {
    "name": "releaseCondition",
    "optional": false
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "COMMAND",
  "traceEvent": "latch.set",
  "carriers": [
   "P00",
   "P03",
   "P06",
   "P07",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-30-O01",
   "H-30-O02"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "WARDEN → WORKFLOW; CORTEX",
  "preconditions": "A latch exists.",
  "receiverAlgorithm": "WORKFLOW moves dependent steps to BLOCKED with reason and release condition. CORTEX is told and must choose: report, replan another method, or ask for clearance.",
  "stateReadWrittenOwner": "writes BLOCKED (WORKFLOW).",
  "awakeBesidesSenderReceiver": "none",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "none.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "latch.set",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-31",
  "schema": "H31.LatchClearanceRequestV1",
  "schemaVersion": 1,
  "senders": [
   "CORTEX"
  ],
  "messages": [
   {
    "messageType": "latch.requestClearance",
    "kind": "COMMAND",
    "recipients": [
     "WARDEN"
    ]
   }
  ],
  "fields": [
   {
    "name": "latchId",
    "optional": false
   },
   {
    "name": "newEvidenceRefs",
    "anyOf": [
     "newEvidenceRefs",
     "changedPlanRef"
    ],
    "arrayFirst": true,
    "exactlyOne": true
   }
  ],
  "deadlineClass": "OWNER_WAIT",
  "idempotencyClass": "COMMAND",
  "traceEvent": "latch.clearance",
  "carriers": [
   "P00",
   "P03",
   "P07",
   "P13",
   "P14",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-31-O01",
   "H-31-O02",
   "H-31-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX → WARDEN",
  "preconditions": "Evidence is new or the plan changed.",
  "receiverAlgorithm": "WARDEN refuses identical evidence, counts attempts, and routes the decision to the owner card or to an independent review (WARDEN sends H-51 to COUNCIL, mode LATCH_CLEARANCE: all nine seats; ASSURANCE independence >= I3 for the new evidence). CORTEX cannot clear.",
  "stateReadWrittenOwner": "updates latch attempts (owner WARDEN).",
  "awakeBesidesSenderReceiver": "COUNCIL, ASSURANCE",
  "deadlineDetail": "OWNER-WAIT: the card/question carries its own expiry (owner pending items default 24 h, a setting, not law); wall time is for display only.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "REFUSED_SAME_EVIDENCE.",
  "changeFromV7": "Independent review through Council now means all nine seats (D-19).",
  "traceEventDetail": "latch.clearance",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-32",
  "schema": "H32.ReconcileProbeQueryV1",
  "schemaVersion": 1,
  "senders": [
   "CORTEX"
  ],
  "messages": [
   {
    "messageType": "reconcile.probe",
    "kind": "QUERY",
    "recipients": [
     "RECONCILER"
    ]
   }
  ],
  "fields": [
   {
    "name": "taskId",
    "optional": false
   },
   {
    "name": "stepId",
    "optional": false
   },
   {
    "name": "operationId",
    "optional": false
   },
   {
    "name": "probeKind",
    "optional": false
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "READ_ONLY",
  "traceEvent": "reconcile.result",
  "carriers": [
   "P00",
   "P03",
   "P09",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-32-O01",
   "H-32-O02",
   "H-32-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX → RECONCILER",
  "preconditions": "Step is OUTCOME_UNKNOWN or INTERRUPTED.",
  "receiverAlgorithm": "RECONCILER reads whether a lost-reply effect happened by operationId/provider receipt using a safe read. The probe itself is a READ_ONLY step sent through the protocol runtime and WARDEN (same twelve-step gate); RECONCILER never calls an adapter directly. It compares the result with the intended effect.",
  "stateReadWrittenOwner": "writes ReconcileRecord (owner RECONCILER); WORKFLOW commits the resulting state.",
  "awakeBesidesSenderReceiver": "PROTOCOL_RUNTIME, WARDEN",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "READ-ONLY: duplicate delivery returns the stored reply for the same correlationId; bounded retry allowed only with an immutable input snapshot.",
  "failureOutcome": "UNKNOWN -> owner attestation (never a guess).",
  "changeFromV7": "CORRECTED (V10 finding N-05): historical row had CORTEX call the capability directly (bypass of the single dispatch gate); routed through RECONCILER and WARDEN.",
  "traceEventDetail": "reconcile.result",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-33",
  "schema": "H33.ResponseComposeCommandV1",
  "schemaVersion": 1,
  "senders": [
   "CORTEX"
  ],
  "messages": [
   {
    "messageType": "response.compose",
    "kind": "COMMAND",
    "recipients": [
     "RESPONSE"
    ]
   }
  ],
  "fields": [
   {
    "name": "reportRecord",
    "optional": false
   },
   {
    "name": "reportExt",
    "optional": false
   },
   {
    "name": "decisionRecord",
    "optional": false
   },
   {
    "name": "styleProfileRef",
    "optional": false
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "COMMAND",
  "traceEvent": "report.composed",
  "carriers": [
   "P00",
   "P03",
   "P16",
   "P17",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-33-O01",
   "H-33-O02",
   "H-33-O03"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX → RESPONSE",
  "preconditions": "Outcome vocabulary value set; three lists computed from Workflow + Assurance.",
  "receiverAlgorithm": "RESPONSE builds claims each with evidence or a label, the three-list report (completed with evidence; not completed; uncertain/unknown), missing MUSTs and offered fillers, and audits that no claim was added or strengthened. It refuses \"done\" without evidence.",
  "stateReadWrittenOwner": "writes ReportRecord (owner RESPONSE).",
  "awakeBesidesSenderReceiver": "LEARNING (style)",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "refuses done without SUCCESS_EVIDENCED.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "report.composed",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-34",
  "schema": "H34.OwnerMessageEventV1",
  "schemaVersion": 1,
  "senders": [
   "RESPONSE"
  ],
  "messages": [
   {
    "messageType": "owner.message",
    "kind": "EVENT",
    "recipients": [
     "OWNER"
    ]
   }
  ],
  "fields": [
   {
    "name": "text",
    "optional": false
   },
   {
    "name": "claims",
    "optional": false,
    "array": true
   },
   {
    "name": "evidenceRefs",
    "optional": false,
    "array": true
   }
  ],
  "deadlineClass": "EVENT",
  "idempotencyClass": "EVENT",
  "traceEvent": "report.issued",
  "carriers": [
   "P00",
   "P01",
   "P17",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-34-O01",
   "H-34-O02"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "RESPONSE → OWNER",
  "preconditions": "Report composed.",
  "receiverAlgorithm": "Shown in chat or on the owner screen; response issuance is an EVENT, not a Workflow state.",
  "stateReadWrittenOwner": "none.",
  "awakeBesidesSenderReceiver": "none",
  "deadlineDetail": "EVENT: no reply deadline; delivery is at-least-once, receivers deduplicate by messageId.",
  "idempotencyRetryRule": "EVENT: at-least-once; receivers deduplicate by messageId; an event never authorizes anything.",
  "failureOutcome": "none.",
  "changeFromV7": "Clarified: RESPONSE_ISSUED is an event (VIBE-F02).",
  "traceEventDetail": "report.issued",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-35",
  "schema": "H35.LearningOutcomeEventV1",
  "schemaVersion": 1,
  "senders": [
   "CORTEX"
  ],
  "messages": [
   {
    "messageType": "learning.outcome",
    "kind": "EVENT",
    "recipients": [
     "LEARNING"
    ]
   }
  ],
  "fields": [
   {
    "name": "outcome",
    "optional": false
   },
   {
    "name": "dossierLabels",
    "optional": false,
    "array": true
   },
   {
    "name": "assuranceResultRef",
    "optional": false
   },
   {
    "name": "ownerCorrections",
    "optional": false,
    "array": true
   }
  ],
  "deadlineClass": "EVENT",
  "idempotencyClass": "EVENT",
  "traceEvent": "learning.recorded",
  "carriers": [
   "P00",
   "P03",
   "P14",
   "P16",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-35-O01",
   "H-35-O02"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX → LEARNING",
  "preconditions": "A closed task.",
  "receiverAlgorithm": "LEARNING classifies any failure, awards experience only on verified contribution with an independent evaluator, updates profiles. Experience/XP is descriptive only and grants nothing.",
  "stateReadWrittenOwner": "writes EXPERIENCE_LEDGER, MISTAKE_LEDGER, PERFORMANCE_LEDGER (owner LEARNING).",
  "awakeBesidesSenderReceiver": "ASSURANCE (evaluator)",
  "deadlineDetail": "EVENT: no reply deadline; delivery is at-least-once, receivers deduplicate by messageId.",
  "idempotencyRetryRule": "EVENT: at-least-once; receivers deduplicate by messageId; an event never authorizes anything.",
  "failureOutcome": "unknown class -> UNKNOWN_PENDING, not scored.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "learning.recorded",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-36",
  "schema": "H36.WeaknessReportEventV1",
  "schemaVersion": 1,
  "senders": [
   "ANY_REGISTERED_PARTICIPANT"
  ],
  "messages": [
   {
    "messageType": "weakness.report",
    "kind": "EVENT",
    "recipients": [
     "LEARNING"
    ]
   }
  ],
  "fields": [
   {
    "name": "weakness",
    "optional": false,
    "nested": true,
    "recordType": "Weakness"
   }
  ],
  "deadlineClass": "EVENT",
  "idempotencyClass": "EVENT",
  "traceEvent": "weakness.recorded",
  "carriers": [
   "P00",
   "P16",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-36-O01",
   "H-36-O02"
  ],
  "taskRequired": false,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "ANY_REGISTERED_PARTICIPANT → LEARNING",
  "preconditions": "Sender is a registered participant.",
  "receiverAlgorithm": "LEARNING keeps one record per signature and raises the count on a repeat.",
  "stateReadWrittenOwner": "writes Weakness (owner LEARNING).",
  "awakeBesidesSenderReceiver": "none",
  "deadlineDetail": "EVENT: no reply deadline; delivery is at-least-once, receivers deduplicate by messageId.",
  "idempotencyRetryRule": "EVENT: at-least-once; receivers deduplicate by messageId; an event never authorizes anything.",
  "failureOutcome": "none.",
  "changeFromV7": "\"any system\" made explicit: any REGISTERED participant (typed sender allowlist).",
  "traceEventDetail": "weakness.recorded",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-37",
  "schema": "H37.OfferRecipeCommandV1",
  "schemaVersion": 1,
  "senders": [
   "CORTEX"
  ],
  "messages": [
   {
    "messageType": "offer.recipe",
    "kind": "COMMAND",
    "recipients": [
     "RESPONSE"
    ]
   }
  ],
  "fields": [
   {
    "name": "verifiedTaskProtocolRef",
    "optional": false
   }
  ],
  "deadlineClass": "EVENT",
  "idempotencyClass": "COMMAND",
  "traceEvent": "recipe.offered",
  "carriers": [
   "P00",
   "P01",
   "P03",
   "P17",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-37-O01",
   "H-37-O02"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX → RESPONSE",
  "preconditions": "Task outcome SUCCESS_EVIDENCED.",
  "receiverAlgorithm": "Offered only after a verified success; saving is a separate owner action, and when P23 exists the save is also a Source Keeper Change (tier rules in section 24).",
  "stateReadWrittenOwner": "none.",
  "awakeBesidesSenderReceiver": "RESPONSE",
  "deadlineDetail": "EVENT: no reply deadline; delivery is at-least-once, receivers deduplicate by messageId.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "none.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "recipe.offered",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-38",
  "schema": "H38.WillTaskCreateCommandV1",
  "schemaVersion": 1,
  "senders": [
   "CORTEX_WILL"
  ],
  "messages": [
   {
    "messageType": "task.createFromWill",
    "kind": "COMMAND",
    "recipients": [
     "WORKFLOW"
    ]
   }
  ],
  "fields": [
   {
    "name": "initiativeId",
    "optional": false
   },
   {
    "name": "brief",
    "optional": false
   },
   {
    "name": "budgetVector",
    "optional": false
   },
   {
    "name": "stopRule",
    "optional": false
   }
  ],
  "deadlineClass": "BACKGROUND",
  "idempotencyClass": "COMMAND",
  "traceEvent": "workflow.created",
  "carriers": [
   "P00",
   "P06",
   "P11",
   "P19",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-38-O01",
   "H-38-O02",
   "H-38-O03"
  ],
  "taskRequired": false,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX_WILL (via CORTEX WILL PORT) → WORKFLOW",
  "preconditions": "Will enabled by the owner setting; initiative within freedom level and budget.",
  "receiverAlgorithm": "WORKFLOW creates a low-priority task with origin CORTEX_WILL; the same state machine, APCC, PEP gate, Council policy and Assurance apply as for foreground work. Foreground owner work pre-empts it.",
  "stateReadWrittenOwner": "writes Task (WORKFLOW).",
  "awakeBesidesSenderReceiver": "RESOURCE_GOVERNOR",
  "deadlineDetail": "BACKGROUND: deadline from the initiative/investigation budget (workload vector), never a fixed second count.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "REFUSED if the Will setting or freedom level forbids it.",
  "changeFromV7": "Sender is the internal CORTEX_WILL module through a CORTEX port, not a peer system.",
  "traceEventDetail": "workflow.created",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-39",
  "schema": "H39.GenesisInvestigateCommandV1",
  "schemaVersion": 1,
  "senders": [
   "CORTEX_WILL"
  ],
  "messages": [
   {
    "messageType": "genesis.investigate",
    "kind": "COMMAND",
    "recipients": [
     "GENESIS"
    ]
   }
  ],
  "fields": [
   {
    "name": "investigationBrief",
    "optional": false,
    "nested": true,
    "recordType": "InvestigationBrief",
    "properties": [
     {
      "name": "area"
     },
     {
      "name": "question"
     },
     {
      "name": "allowedEffects",
      "array": true,
      "enum": [
       "READ_ONLY",
       "LOCAL_COMPUTE"
      ]
     },
     {
      "name": "budgetVector"
     },
     {
      "name": "successTest"
     },
     {
      "name": "stopRule"
     },
     {
      "name": "evidenceClass",
      "enum": [
       "PRODUCTION",
       "TEST_HARNESS",
       "SIMULATION",
       "UNCLASSIFIED"
      ]
     }
    ]
   }
  ],
  "deadlineClass": "BACKGROUND",
  "idempotencyClass": "COMMAND",
  "traceEvent": "genesis.investigated",
  "carriers": [
   "P00",
   "P04",
   "P05",
   "P11",
   "P12",
   "P15",
   "P19",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-39-O01",
   "H-39-O02",
   "H-39-O03"
  ],
  "taskRequired": false,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX_WILL (via CORTEX) → GENESIS",
  "preconditions": "Brief within Will budget; effects limited to READ_ONLY or LOCAL_COMPUTE on immutable copies.",
  "receiverAlgorithm": "GENESIS plans experiments, runs them in the sandbox on immutable copies, returns an InvestigationReport. It cannot edit MAIN, approve or certify itself.",
  "stateReadWrittenOwner": "writes InvestigationReport (owner GENESIS).",
  "awakeBesidesSenderReceiver": "RELATION, MEMORY, QUANT, RESOURCE_GOVERNOR",
  "deadlineDetail": "BACKGROUND: deadline from the initiative/investigation budget (workload vector), never a fixed second count.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "OVER_BUDGET stops and says so.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "genesis.investigated",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-40",
  "schema": "H40.GenesisReportReplyV1",
  "schemaVersion": 1,
  "senders": [
   "GENESIS"
  ],
  "messages": [
   {
    "messageType": "genesis.report",
    "kind": "REPLY",
    "recipients": [
     "CORTEX_WILL"
    ]
   }
  ],
  "fields": [
   {
    "name": "findings",
    "optional": false,
    "array": true
   },
   {
    "name": "proposals",
    "optional": false,
    "array": true
   },
   {
    "name": "negativeResults",
    "optional": false,
    "array": true
   }
  ],
  "deadlineClass": "BACKGROUND",
  "idempotencyClass": "REPLY",
  "traceEvent": "genesis.reported",
  "carriers": [
   "P00",
   "P11",
   "P15",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-40-O01",
   "H-40-O02"
  ],
  "taskRequired": false,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "GENESIS → CORTEX_WILL (via CORTEX)",
  "preconditions": "Binds to H-39 correlation.",
  "receiverAlgorithm": "The Will evaluates the report, never accepts it blindly, turns usable items into Proposals and the rest into journal lines. Negative results are retained.",
  "stateReadWrittenOwner": "writes Proposals (owner CORTEX_WILL).",
  "awakeBesidesSenderReceiver": "none",
  "deadlineDetail": "BACKGROUND: deadline from the initiative/investigation budget (workload vector), never a fixed second count.",
  "idempotencyRetryRule": "REPLY: binds to the correlationId of its request; a duplicate reply is ignored after the first is stored; a reply with no open request is rejected and traced.",
  "failureOutcome": "none.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "genesis.reported",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-41",
  "schema": "H41.CouncilRetrospectiveCommandV2",
  "schemaVersion": 2,
  "senders": [
   "CORTEX_WILL"
  ],
  "messages": [
   {
    "messageType": "council.reviewPast",
    "kind": "COMMAND",
    "recipients": [
     "COUNCIL"
    ]
   }
  ],
  "fields": [
   {
    "name": "mode",
    "literal": "RETROSPECTIVE"
   },
   {
    "name": "sample",
    "optional": false,
    "array": true,
    "itemType": "object",
    "itemProperties": [
     {
      "name": "decisionRef"
     },
     {
      "name": "outcomeRef"
     }
    ]
   },
   {
    "name": "area",
    "optional": false
   }
  ],
  "deadlineClass": "BACKGROUND",
  "idempotencyClass": "COMMAND",
  "traceEvent": "council.dossier",
  "carriers": [
   "P00",
   "P11",
   "P13",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-41-O01",
   "H-41-O02",
   "H-41-O03"
  ],
  "taskRequired": false,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX_WILL (via CORTEX) → COUNCIL",
  "preconditions": "A sample of recorded decisions with outcomes.",
  "receiverAlgorithm": "The Convener runs ALL NINE seats in retrospective mode (each with its retrospective question, section 6.4 matrix), each returning a fresh typed report. The result is ADVISORY only: it cannot hold, because nothing is pending. Findings are PRODUCTION evidence for the Will, LEARNING and Weakness records.",
  "stateReadWrittenOwner": "writes Dossier (owner COUNCIL).",
  "awakeBesidesSenderReceiver": "as H-12",
  "deadlineDetail": "BACKGROUND: deadline from the initiative/investigation budget (workload vector), never a fixed second count.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "incomplete -> INCONCLUSIVE advisory.",
  "changeFromV7": "CLARIFIED (D-19): retrospective review is advisory but never a subset of seats.",
  "traceEventDetail": "council.dossier",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-42",
  "schema": "H42.WillQuestionCommandV1",
  "schemaVersion": 1,
  "senders": [
   "CORTEX_WILL"
  ],
  "messages": [
   {
    "messageType": "ask.ownerQueued",
    "kind": "COMMAND",
    "recipients": [
     "DIALOGUE"
    ]
   }
  ],
  "fields": [
   {
    "name": "question",
    "optional": false
   },
   {
    "name": "desireRef",
    "optional": false
   },
   {
    "name": "reason",
    "optional": false
   },
   {
    "name": "subject",
    "optional": false
   }
  ],
  "deadlineClass": "OWNER_WAIT",
  "idempotencyClass": "COMMAND",
  "traceEvent": "will.asked",
  "carriers": [
   "P00",
   "P01",
   "P11",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-42-O01",
   "H-42-O02",
   "H-42-O03"
  ],
  "taskRequired": false,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX_WILL (via CORTEX) → DIALOGUE",
  "preconditions": "Will enabled.",
  "receiverAlgorithm": "DIALOGUE asks only at a natural pause, never during a task, one at a time, with the reason; an ignored question becomes stale, is listed, and is not asked again for 14 days (default).",
  "stateReadWrittenOwner": "writes queued question (DIALOGUE).",
  "awakeBesidesSenderReceiver": "RESPONSE",
  "deadlineDetail": "OWNER-WAIT: the card/question carries its own expiry (owner pending items default 24 h, a setting, not law); wall time is for display only.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "ignored -> stale.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "will.asked",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-43",
  "schema": "H43.CouncilCandidateCommandV2",
  "schemaVersion": 2,
  "senders": [
   "GENESIS"
  ],
  "messages": [
   {
    "messageType": "council.reviewCandidate",
    "kind": "COMMAND",
    "recipients": [
     "COUNCIL"
    ]
   }
  ],
  "fields": [
   {
    "name": "mode",
    "literal": "CANDIDATE"
   },
   {
    "name": "change",
    "optional": false,
    "nested": true
   },
   {
    "name": "testEvidence",
    "optional": false,
    "array": true
   },
   {
    "name": "weaknessRef",
    "optional": false
   },
   {
    "name": "sourceHash",
    "optional": false
   }
  ],
  "deadlineClass": "BACKGROUND",
  "idempotencyClass": "COMMAND",
  "traceEvent": "council.dossier",
  "carriers": [
   "P00",
   "P13",
   "P15",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-43-O01",
   "H-43-O02",
   "H-43-O03"
  ],
  "taskRequired": false,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "GENESIS → COUNCIL",
  "preconditions": "Change has immutable hash and test evidence with an evidence class captured at run time.",
  "receiverAlgorithm": "The Convener treats the Change as a plan and runs ALL NINE seats (candidate-mode questions in section 6.4); a seat whose subject genuinely does not apply (e.g. TIME for a pure wording change) returns NOT_APPLICABLE with its reason after recording its applicability test. The Dossier travels with the Change and is shown on the owner's approval card; a HOLD keeps the Change PENDING; nothing is ever auto-saved.",
  "stateReadWrittenOwner": "writes Dossier (COUNCIL).",
  "awakeBesidesSenderReceiver": "as H-12",
  "deadlineDetail": "BACKGROUND: deadline from the initiative/investigation budget (workload vector), never a fixed second count.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "incomplete -> INCONCLUSIVE; the Change stays PENDING.",
  "changeFromV7": "SUPERSEDED (D-19, VIBE-F01): historical row listed five seats (PURPOSE, CRITIC, FAILURE, OTHERS, GAPS). V10: all nine.",
  "traceEventDetail": "council.dossier",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-44",
  "schema": "H44.SourceProposeCommandV1",
  "schemaVersion": 1,
  "senders": [
   "GENESIS"
  ],
  "messages": [
   {
    "messageType": "source.propose",
    "kind": "COMMAND",
    "recipients": [
     "SOURCE_KEEPER"
    ]
   }
  ],
  "fields": [
   {
    "name": "change",
    "optional": false
   },
   {
    "name": "dossierRef",
    "optional": false
   },
   {
    "name": "testEvidence",
    "optional": false,
    "array": true
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "COMMAND",
  "traceEvent": "source.proposed",
  "carriers": [
   "P00",
   "P15",
   "P21",
   "P22",
   "P23"
  ],
  "obligations": [
   "H-44-O01",
   "H-44-O02",
   "H-44-O03"
  ],
  "taskRequired": false,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "GENESIS → SOURCE_KEEPER",
  "preconditions": "Dossier is COMPLETE (nine seats).",
  "receiverAlgorithm": "Source Keeper classifies the tier (section 24 algorithm), tests, keeps the Change PENDING. It refuses a MUST write that loosens a check without RED handling and refuses an incomplete Council dossier.",
  "stateReadWrittenOwner": "writes Change PENDING (owner SOURCE_KEEPER).",
  "awakeBesidesSenderReceiver": "CANDIDATE_STORE",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "refuses loosening a MUST as non-RED, or an incomplete dossier.",
  "changeFromV7": "Dossier completeness required.",
  "traceEventDetail": "source.proposed",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-45",
  "schema": "H45.ChangeApprovalRequestV2",
  "schemaVersion": 2,
  "senders": [
   "SOURCE_KEEPER"
  ],
  "messages": [
   {
    "messageType": "approval.requestChange",
    "kind": "COMMAND",
    "recipients": [
     "WARDEN"
    ]
   }
  ],
  "fields": [
   {
    "name": "changeCard",
    "optional": false,
    "nested": true
   }
  ],
  "deadlineClass": "OWNER_WAIT",
  "idempotencyClass": "COMMAND",
  "traceEvent": "approval.requested",
  "carriers": [
   "P00",
   "P01",
   "P07",
   "P20",
   "P21",
   "P22",
   "P23"
  ],
  "obligations": [
   "H-45-O01",
   "H-45-O02"
  ],
  "taskRequired": false,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "SOURCE_KEEPER → WARDEN",
  "preconditions": "Change PENDING and TESTED.",
  "receiverAlgorithm": "As H-17; the save happens only after an authenticated owner.approved bound to this change card.",
  "stateReadWrittenOwner": "as H-17.",
  "awakeBesidesSenderReceiver": "OWNER_APPROVAL_UI",
  "deadlineDetail": "OWNER-WAIT: the card/question carries its own expiry (owner pending items default 24 h, a setting, not law); wall time is for display only.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "expired -> Change stays PENDING.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "approval.requested",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-46",
  "schema": "H46.TraceRecordEventV1",
  "schemaVersion": 1,
  "senders": [
   "ANY_REGISTERED_PARTICIPANT"
  ],
  "messages": [
   {
    "messageType": "trace.record",
    "kind": "EVENT",
    "recipients": [
     "TRACE"
    ]
   }
  ],
  "fields": [
   {
    "name": "ids",
    "optional": false
   },
   {
    "name": "hashes",
    "optional": false
   },
   {
    "name": "labels",
    "optional": false
   },
   {
    "name": "detail",
    "optional": true,
    "note": "only if Full TRACE on"
   }
  ],
  "deadlineClass": "EVENT",
  "idempotencyClass": "EVENT",
  "traceEvent": "(itself)",
  "carriers": [
   "P00",
   "P08",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-46-O01",
   "H-46-O02",
   "H-46-O03"
  ],
  "taskRequired": false,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "ANY_REGISTERED_PARTICIPANT → TRACE",
  "preconditions": "Sender registered.",
  "receiverAlgorithm": "TRACE appends to the hash chain (append-only). If the security append fails, effects hold (fault latch rules).",
  "stateReadWrittenOwner": "writes TRACE and security journal (owner TRACE).",
  "awakeBesidesSenderReceiver": "none",
  "deadlineDetail": "EVENT: no reply deadline; delivery is at-least-once, receivers deduplicate by messageId.",
  "idempotencyRetryRule": "EVENT: at-least-once; receivers deduplicate by messageId; an event never authorizes anything.",
  "failureOutcome": "EFFECTS_HOLD.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "(itself)",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-47",
  "schema": "H47.RegistryRegisterCommandV1",
  "schemaVersion": 1,
  "senders": [
   "CORTEX"
  ],
  "messages": [
   {
    "messageType": "registry.register",
    "kind": "COMMAND",
    "recipients": [
     "PROTOCOL_RUNTIME"
    ]
   }
  ],
  "fields": [
   {
    "name": "entry",
    "optional": false,
    "nested": true
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "COMMAND",
  "traceEvent": "registry.registered",
  "carriers": [
   "P00",
   "P03",
   "P18",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-47-O01",
   "H-47-O02",
   "H-47-O03"
  ],
  "taskRequired": false,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX → PROTOCOL_RUNTIME",
  "preconditions": "Entry typed and bounded (2 to 8 steps, no loops, no nesting; MAIN recipe rules).",
  "receiverAlgorithm": "Lint (ids exist, no loop, no nested recipe, no Library reference), then register; origin TASK lives for the task only; protected entries cannot be overridden.",
  "stateReadWrittenOwner": "writes registry entry (PROTOCOL_RUNTIME).",
  "awakeBesidesSenderReceiver": "none",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "typed refusal.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "registry.registered",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-48",
  "schema": "H48.OwnerNotifyCommandV1",
  "schemaVersion": 1,
  "senders": [
   "ANY_REGISTERED_PARTICIPANT"
  ],
  "messages": [
   {
    "messageType": "owner.notify",
    "kind": "COMMAND",
    "recipients": [
     "RESPONSE"
    ]
   }
  ],
  "fields": [
   {
    "name": "text",
    "optional": false
   },
   {
    "name": "sourceParticipant",
    "optional": false
   }
  ],
  "deadlineClass": "EVENT",
  "idempotencyClass": "COMMAND",
  "traceEvent": "owner.notified",
  "carriers": [
   "P00",
   "P01",
   "P17",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-48-O01",
   "H-48-O02"
  ],
  "taskRequired": false,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "ANY_REGISTERED_PARTICIPANT → RESPONSE",
  "preconditions": "Sender registered.",
  "receiverAlgorithm": "Shown only if the owner's notification settings allow; never steals focus.",
  "stateReadWrittenOwner": "none.",
  "awakeBesidesSenderReceiver": "none",
  "deadlineDetail": "EVENT: no reply deadline; delivery is at-least-once, receivers deduplicate by messageId.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "none.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "owner.notified",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-49",
  "schema": "H49.GenesisAssignCommandV1",
  "schemaVersion": 1,
  "senders": [
   "CORTEX"
  ],
  "messages": [
   {
    "messageType": "genesis.assign",
    "kind": "COMMAND",
    "recipients": [
     "GENESIS"
    ]
   }
  ],
  "fields": [
   {
    "name": "weaknessId",
    "optional": false
   },
   {
    "name": "productionEvidenceRefs",
    "optional": false,
    "array": true
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "COMMAND",
  "traceEvent": "genesis.assigned",
  "carriers": [
   "P00",
   "P03",
   "P04",
   "P05",
   "P15",
   "P19",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-49-O01",
   "H-49-O02"
  ],
  "taskRequired": false,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "CORTEX → GENESIS",
  "preconditions": "Weakness triaged and assigned to GENESIS.",
  "receiverAlgorithm": "GENESIS's intake desk checks the evidence class (PRODUCTION only) and starts evolution work on a copy; a knowledge-missing weakness is never assigned here.",
  "stateReadWrittenOwner": "writes assignment (GENESIS).",
  "awakeBesidesSenderReceiver": "RELATION, MEMORY, RESOURCE_GOVERNOR",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile; the V7 blanket 10 s (A-33) is historical only.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "refuses non-PRODUCTION evidence.",
  "changeFromV7": "none (normalized wording only).",
  "traceEventDetail": "genesis.assigned",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-50",
  "schema": "H50.TransitionRequestCommandV1",
  "schemaVersion": 1,
  "senders": [
   "INTAKE",
   "CYPHER",
   "CORTEX",
   "WARDEN",
   "ASSURANCE",
   "RESOURCE_GOVERNOR",
   "RECONCILER",
   "OWNER_APPROVAL_UI"
  ],
  "messages": [
   {
    "messageType": "task.requestTransition",
    "kind": "COMMAND",
    "recipients": [
     "WORKFLOW"
    ]
   }
  ],
  "fields": [
   {
    "name": "taskId",
    "optional": false
   },
   {
    "name": "stepId",
    "optional": true
   },
   {
    "name": "fromState",
    "optional": false
   },
   {
    "name": "toState",
    "optional": false
   },
   {
    "name": "reasonCode",
    "optional": false
   },
   {
    "name": "evidenceRefs",
    "optional": false,
    "array": true
   },
   {
    "name": "expectedWorkflowVersion",
    "optional": false
   },
   {
    "name": "requesterRole",
    "optional": false
   }
  ],
  "deadlineClass": "LOCAL",
  "idempotencyClass": "COMMAND",
  "traceEvent": "workflow.transitionRequested",
  "carriers": [
   "P00",
   "P01",
   "P02",
   "P03",
   "P06",
   "P07",
   "P09",
   "P14",
   "P19",
   "P20",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-50-O01",
   "H-50-O02",
   "H-50-O03",
   "H-50-O04",
   "H-50-O05"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "INTAKE; CYPHER; CORTEX; WARDEN; ASSURANCE; RESOURCE_GOVERNOR; RECONCILER; OWNER_APPROVAL_UI → WORKFLOW",
  "preconditions": "The requester is the allowed requester for `toState` in the section 8.3.1 table; OWNER_APPROVAL_UI may request only `CANCEL_REQUESTED` (the authenticated owner cancellation), never anything from chat text.",
  "receiverAlgorithm": "WORKFLOW checks the requester against the 8.3.1 table, checks that the edge `fromState → toState` exists in `workflowTransitions.v2` and its guard holds, checks `expectedWorkflowVersion` (CAS) and the fencing epoch, commits the transition with reason and previous-state hash, and emits H-25. It refuses otherwise with a typed reason. This row is the message that every other row means when it says \"requests X (WORKFLOW commits)\": H-03, H-05, H-09, H-17, H-30, H-32, the Resource Governor hold, the Assurance result for VERIFYING / COMPLETED / COMPLETED_UNVERIFIED, and owner cancellation. Those rows keep their own payloads; this row carries only the state request.",
  "stateReadWrittenOwner": "reads Task; writes Task state (owner WORKFLOW).",
  "awakeBesidesSenderReceiver": "none",
  "deadlineDetail": "LOCAL: deadline = profile-derived (monotonic clock + boot/session epoch). Placeholder default 10 s until measured on the device profile.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "`REFUSED_UNAUTHORIZED_REQUESTER`, `REFUSED_ILLEGAL_EDGE`, `REFUSED_STALE_VERSION`; each is traced and changes nothing.",
  "changeFromV7": "ADDED in V10.2 (closes silent transition-request arrows; L-NO-SILENT-HANDOVER).",
  "traceEventDetail": "workflow.transitionRequested",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 },
 {
  "id": "H-51",
  "schema": "H51.CouncilClearanceCommandV1",
  "schemaVersion": 1,
  "senders": [
   "WARDEN"
  ],
  "messages": [
   {
    "messageType": "council.reviewClearance",
    "kind": "COMMAND",
    "recipients": [
     "COUNCIL"
    ]
   }
  ],
  "fields": [
   {
    "name": "mode",
    "literal": "LATCH_CLEARANCE"
   },
   {
    "name": "latchId",
    "optional": false
   },
   {
    "name": "scope",
    "optional": false
   },
   {
    "name": "newEvidenceRefs",
    "anyOf": [
     "newEvidenceRefs",
     "changedPlanRef"
    ],
    "arrayFirst": true,
    "exactlyOne": true
   },
   {
    "name": "planHash",
    "optional": true
   }
  ],
  "deadlineClass": "OWNER_WAIT",
  "idempotencyClass": "COMMAND",
  "traceEvent": "council.dossier",
  "carriers": [
   "P00",
   "P07",
   "P13",
   "P14",
   "P21",
   "P22"
  ],
  "obligations": [
   "H-51-O01",
   "H-51-O02",
   "H-51-O03",
   "H-51-O04"
  ],
  "taskRequired": true,
  "status": "DIRECTOR_NORMALIZED",
  "routeDescription": "WARDEN → COUNCIL",
  "preconditions": "H-31 already refused identical evidence; the evidence is new or the plan changed.",
  "receiverAlgorithm": "The Convener runs the same twelve steps as H-12 with all nine seats, each answering its PLAN-column question against the changed plan or the new evidence (section 6.4, mode LATCH_CLEARANCE). The dossier is returned by H-14 to WARDEN. It is evidence for WARDEN and for the owner card, and it cannot clear the latch; only the owner, or WARDEN after this review plus an ASSURANCE result at I3 or better, can.",
  "stateReadWrittenOwner": "writes Dossier (owner COUNCIL).",
  "awakeBesidesSenderReceiver": "as H-12, plus ASSURANCE (stored results, read only).",
  "deadlineDetail": "OWNER-WAIT: the card carries its own expiry; the review itself uses profile-derived deadlines.",
  "idempotencyRetryRule": "COMMAND, no external effect: dedupe by messageId/idempotencyKey; a duplicate returns the stored result; a changed payload under the same key is rejected.",
  "failureOutcome": "incomplete -> INCONCLUSIVE; the latch stays in place.",
  "changeFromV7": "ADDED in V10.2 (H-31 used an independent Council review with no row, mode or reply path).",
  "traceEventDetail": "council.dossier",
  "statusSourceText": "`DIRECTOR_NORMALIZED` (not SOURCE_VERIFIED, not BUILD_READY)."
 }
] as const;
