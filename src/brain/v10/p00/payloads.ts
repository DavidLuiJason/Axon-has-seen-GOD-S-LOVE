// GENERATED from the plan's Annex B payload schemas (key fields only). Nested records are opaque objects here; the
// part that owns the record type refines them. Do not edit by hand.
import type { MonoStamp } from './message.ts';
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

export interface H01_InputArrivedEventV1 {
  readonly channel: Json;
  readonly rawPayloadRef?: Json;
  readonly text?: Json;
  readonly receivedAt: MonoStamp;
  readonly originHint: Json;
}
export interface H02_TaskCreateCommandV1 {
  readonly inputEnvelopeId: Json;
  readonly origin: Json;
  readonly priority: Json;
  readonly taskKindHint: Json;
}
export interface H03_UnderstandRequestCommandV1 {
  readonly taskId: Json;
  readonly inputEnvelopeIds: Json[];
  readonly contextIds: Json[];
}
export interface H04_UnderstandingQueryV1 {
  readonly queryKind: Json;
  readonly pattern: Json;
  readonly scope: Json;
  readonly limit: Json;
}
export interface H05_DecideFrameCommandV1 {
  readonly taskId: Json;
  readonly intentFrame: Json;
  readonly understandingRecord: Json;
  readonly thingRef?: Json;
  readonly reconciliation?: Json;
}
export interface H06_KnowledgeQueryV1 {
  readonly queryKind: Json;
  readonly thingType?: Json;
  readonly keywords: Json[];
  readonly scope: Json;
}
export interface H07_CapabilityQueryV1 {
  readonly taskClass: Json;
  readonly thingType?: Json;
  readonly capabilityId?: Json;
}
export interface H08_ResourcesDecideQueryV1 {
  readonly stepClass: Json;
  readonly estimatedWorkloadVector: Json;
}
export interface H09_AskOwnerCommandV1 {
  readonly taskId: Json;
  readonly questions: Json[];
  readonly options: Json[];
  readonly recommendedOption?: Json;
  readonly reason: Json;
}
export interface H10_JudgmentAnnotateQueryV1 {
  readonly planId: Json;
  readonly planVersion: Json;
  readonly planHash: Json;
}
export interface H11_AttachPlanCommandV1 {
  readonly taskId: Json;
  readonly planId: Json;
  readonly planVersion: Json;
  readonly planHash: Json;
  readonly expectedWorkflowVersion: Json;
}
export interface H12_CouncilReviewCommandV2 {
  readonly mode: "PLAN" | "POST_RESULT";
  readonly councilBrief: { [key: string]: Json };
}
export interface H13_SeatReadQueryV1 {
  readonly seat: Json;
  readonly queryKind: Json;
  readonly pattern: Json;
  readonly scope: Json;
}
export interface H14_CouncilDossierReplyV2 {
  readonly dossier: { [key: string]: Json };
  readonly dossierExt: { [key: string]: Json };
}
export interface H15_CouncilRereviewCommandV2 {
  readonly revisedPlan: Json;
  readonly newPlanHash: Json;
  readonly revision: Json;
  readonly addresses: Json[];
  readonly priorDossierRef: Json;
}
export interface H16_EscalateOwnerCommandV1 {
  readonly taskId: Json;
  readonly verdict: Json;
  readonly findings: Json[];
  readonly choices: Json[];
}
export interface H17_ApprovalRequestCommandV2 {
  readonly approvalCard: { [key: string]: Json };
}
export interface H18_OwnerDecisionEventV2 {
  readonly approvalId: Json;
  readonly challengeResponse: Json;
  readonly cardHash: Json;
  readonly assuranceLevelUsed: Json;
  readonly sessionId: Json;
  readonly decidedAt: MonoStamp;
}
export interface H19_ProtocolRunCommandV1 {
  readonly taskId: Json;
  readonly stepId: Json;
  readonly protocolId: Json;
  readonly boundArgs: Json;
  readonly operationId: Json;
}
export interface H20_GrantIssueCommandV1 {
  readonly stepId: Json;
  readonly planVersion: Json;
  readonly workflowId: Json;
  readonly argsHash: Json;
}
export interface H21_DispatchCommandV2 {
  readonly dispatchEnvelope: { [key: string]: Json };
}
export interface H22_StepRecordCommandV2 {
  readonly stepId: Json;
  readonly operationId: Json;
  readonly fencingEpoch: Json;
  readonly phase: "INTENT" | "OUTCOME";
  readonly intent?: Json;
  readonly outcome?: "SUCCESS" | "FAILURE" | "UNKNOWN";
  readonly receiptRef?: Json;
}
export interface H23_CapabilityInvokeCommandV1 {
  readonly capabilityId: Json;
  readonly version: Json;
  readonly args: Json;
  readonly operationId: Json;
}
export interface H24_ProtocolResultReplyV1 {
  readonly runRecord: { [key: string]: Json };
  readonly outputRef: Json;
  readonly outcome: Json;
}
export interface H25_WorkflowStateChangedEventV1 {
  readonly taskId: Json;
  readonly from: Json;
  readonly to: Json;
  readonly reasonCode: Json;
  readonly workflowVersion: Json;
  readonly at: MonoStamp;
}
export interface H26_AssuranceVerifyCommandV1 {
  readonly taskId: Json;
  readonly stepId: Json;
  readonly acceptanceCriteria: Json[];
  readonly musts: Json[];
  readonly evidenceRefs: Json[];
  readonly tier: Json;
}
export interface H27_CapabilityVerifyQueryV1 {
  readonly stepId: Json;
  readonly outputRef: Json;
  readonly verifierId: Json;
}
export interface H28_AssuranceResultReplyV1 {
  readonly assuranceResult: { [key: string]: Json };
}
export interface H29_AssuranceFaultEventV1 {
  readonly resultId: Json;
  readonly capabilityId: Json;
  readonly targetClass: Json;
  readonly effectClass: Json;
  readonly evidenceRefs: Json;
}
export interface H30_TaskBlockCommandV1 {
  readonly latchId: Json;
  readonly scope: Json;
  readonly reason: Json;
  readonly releaseCondition: Json;
}
export interface H31_LatchClearanceRequestV1 {
  readonly latchId: Json;
  readonly newEvidenceRefs?: Json;
  readonly changedPlanRef?: Json;
}
export interface H32_ReconcileProbeQueryV1 {
  readonly taskId: Json;
  readonly stepId: Json;
  readonly operationId: Json;
  readonly probeKind: Json;
}
export interface H33_ResponseComposeCommandV1 {
  readonly reportRecord: Json;
  readonly reportExt: Json;
  readonly decisionRecord: Json;
  readonly styleProfileRef: Json;
}
export interface H34_OwnerMessageEventV1 {
  readonly text: Json;
  readonly claims: Json[];
  readonly evidenceRefs: Json[];
}
export interface H35_LearningOutcomeEventV1 {
  readonly outcome: Json;
  readonly dossierLabels: Json[];
  readonly assuranceResultRef: Json;
  readonly ownerCorrections: Json[];
}
export interface H36_WeaknessReportEventV1 {
  readonly weakness: { [key: string]: Json };
}
export interface H37_OfferRecipeCommandV1 {
  readonly verifiedTaskProtocolRef: Json;
}
export interface H38_WillTaskCreateCommandV1 {
  readonly initiativeId: Json;
  readonly brief: Json;
  readonly budgetVector: Json;
  readonly stopRule: Json;
}
export interface H39_GenesisInvestigateCommandV1 {
  readonly investigationBrief: { [key: string]: Json };
}
export interface H40_GenesisReportReplyV1 {
  readonly findings: Json[];
  readonly proposals: Json[];
  readonly negativeResults: Json[];
}
export interface H41_CouncilRetrospectiveCommandV2 {
  readonly mode: "RETROSPECTIVE";
  readonly sample: Json[];
  readonly area: Json;
}
export interface H42_WillQuestionCommandV1 {
  readonly question: Json;
  readonly desireRef: Json;
  readonly reason: Json;
  readonly subject: Json;
}
export interface H43_CouncilCandidateCommandV2 {
  readonly mode: "CANDIDATE";
  readonly change: { [key: string]: Json };
  readonly testEvidence: Json[];
  readonly weaknessRef: Json;
  readonly sourceHash: Json;
}
export interface H44_SourceProposeCommandV1 {
  readonly change: Json;
  readonly dossierRef: Json;
  readonly testEvidence: Json[];
}
export interface H45_ChangeApprovalRequestV2 {
  readonly changeCard: { [key: string]: Json };
}
export interface H46_TraceRecordEventV1 {
  readonly ids: Json;
  readonly hashes: Json;
  readonly labels: Json;
  readonly detail?: Json;
}
export interface H47_RegistryRegisterCommandV1 {
  readonly entry: { [key: string]: Json };
}
export interface H48_OwnerNotifyCommandV1 {
  readonly text: Json;
  readonly sourceParticipant: Json;
}
export interface H49_GenesisAssignCommandV1 {
  readonly weaknessId: Json;
  readonly productionEvidenceRefs: Json[];
}
export interface H50_TransitionRequestCommandV1 {
  readonly taskId: Json;
  readonly stepId?: Json;
  readonly fromState: Json;
  readonly toState: Json;
  readonly reasonCode: Json;
  readonly evidenceRefs: Json[];
  readonly expectedWorkflowVersion: Json;
  readonly requesterRole: Json;
}
export interface H51_CouncilClearanceCommandV1 {
  readonly mode: "LATCH_CLEARANCE";
  readonly latchId: Json;
  readonly scope: Json;
  readonly newEvidenceRefs?: Json;
  readonly changedPlanRef?: Json;
  readonly planHash?: Json;
}

export interface BrainPayloadMap {
  readonly "input.arrived": H01_InputArrivedEventV1;
  readonly "task.create": H02_TaskCreateCommandV1;
  readonly "understand.request": H03_UnderstandRequestCommandV1;
  readonly "memory.retrieve": H04_UnderstandingQueryV1 | H06_KnowledgeQueryV1;
  readonly "relation.expand": H04_UnderstandingQueryV1 | H06_KnowledgeQueryV1;
  readonly "relation.contradictions": H04_UnderstandingQueryV1;
  readonly "knowledge.identifyThing": H04_UnderstandingQueryV1;
  readonly "decide.frame": H05_DecideFrameCommandV1;
  readonly "knowledge.forThing": H06_KnowledgeQueryV1;
  readonly "knowledge.search": H06_KnowledgeQueryV1;
  readonly "source.find": H06_KnowledgeQueryV1;
  readonly "capability.list": H07_CapabilityQueryV1;
  readonly "capability.profile": H07_CapabilityQueryV1;
  readonly "registry.list": H07_CapabilityQueryV1;
  readonly "resources.decide": H08_ResourcesDecideQueryV1;
  readonly "ask.owner": H09_AskOwnerCommandV1;
  readonly "judgment.annotate": H10_JudgmentAnnotateQueryV1;
  readonly "task.attachPlan": H11_AttachPlanCommandV1;
  readonly "council.review": H12_CouncilReviewCommandV2;
  readonly "council.seatRead": H13_SeatReadQueryV1;
  readonly "council.dossier": H14_CouncilDossierReplyV2;
  readonly "council.rereview": H15_CouncilRereviewCommandV2;
  readonly "escalate.owner": H16_EscalateOwnerCommandV1;
  readonly "approval.request": H17_ApprovalRequestCommandV2;
  readonly "owner.approved": H18_OwnerDecisionEventV2;
  readonly "owner.declined": H18_OwnerDecisionEventV2;
  readonly "protocol.run": H19_ProtocolRunCommandV1;
  readonly "grant.issue": H20_GrantIssueCommandV1;
  readonly "dispatch": H21_DispatchCommandV2;
  readonly "step.writeAhead": H22_StepRecordCommandV2;
  readonly "step.outcome": H22_StepRecordCommandV2;
  readonly "capability.invoke": H23_CapabilityInvokeCommandV1;
  readonly "protocol.result": H24_ProtocolResultReplyV1;
  readonly "workflow.stateChanged": H25_WorkflowStateChangedEventV1;
  readonly "assurance.verify": H26_AssuranceVerifyCommandV1;
  readonly "capability.verify": H27_CapabilityVerifyQueryV1;
  readonly "assurance.result": H28_AssuranceResultReplyV1;
  readonly "assurance.fault": H29_AssuranceFaultEventV1;
  readonly "task.block": H30_TaskBlockCommandV1;
  readonly "latch.set": H30_TaskBlockCommandV1;
  readonly "latch.requestClearance": H31_LatchClearanceRequestV1;
  readonly "reconcile.probe": H32_ReconcileProbeQueryV1;
  readonly "response.compose": H33_ResponseComposeCommandV1;
  readonly "owner.message": H34_OwnerMessageEventV1;
  readonly "learning.outcome": H35_LearningOutcomeEventV1;
  readonly "weakness.report": H36_WeaknessReportEventV1;
  readonly "offer.recipe": H37_OfferRecipeCommandV1;
  readonly "task.createFromWill": H38_WillTaskCreateCommandV1;
  readonly "genesis.investigate": H39_GenesisInvestigateCommandV1;
  readonly "genesis.report": H40_GenesisReportReplyV1;
  readonly "council.reviewPast": H41_CouncilRetrospectiveCommandV2;
  readonly "ask.ownerQueued": H42_WillQuestionCommandV1;
  readonly "council.reviewCandidate": H43_CouncilCandidateCommandV2;
  readonly "source.propose": H44_SourceProposeCommandV1;
  readonly "approval.requestChange": H45_ChangeApprovalRequestV2;
  readonly "trace.record": H46_TraceRecordEventV1;
  readonly "registry.register": H47_RegistryRegisterCommandV1;
  readonly "owner.notify": H48_OwnerNotifyCommandV1;
  readonly "genesis.assign": H49_GenesisAssignCommandV1;
  readonly "task.requestTransition": H50_TransitionRequestCommandV1;
  readonly "council.reviewClearance": H51_CouncilClearanceCommandV1;
}
export type BrainMessageType = keyof BrainPayloadMap;
