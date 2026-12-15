// P00 — the ports P00 can define from the plan alone. Other ports (durable store, TRACE store, WARDEN gate, Workflow store,
// Knowledge Library store) belong to the parts that own them (P05b, P06, P07, P08) and are NOT invented here.
import type { BrainMessage, MonoStamp } from './message.ts';
import type { Json } from './payloads.ts';

/** Monotonic clock with boot/session identity (plan 7.2): wall time is for display only. */
export interface ClockPort { nowMono(): MonoStamp; wallIso(): string }

export interface TraceRecord { readonly event: string; readonly messageId?: string; readonly taskId?: string; readonly detail?: Json }
export type TraceWrite = { readonly ok: true } | { readonly ok: false; readonly error: string };
export interface TracePort { record(entry: TraceRecord): TraceWrite }

/** A participant's inbound side. Receivers must tolerate at-least-once delivery. */
export type HandlerResult = { readonly status: 'HANDLED'; readonly reply?: BrainMessage } | { readonly status: 'REFUSED'; readonly code: string };
export interface ParticipantPort { handle(message: BrainMessage): HandlerResult }

export type SendResult =
  | { readonly status: 'DELIVERED'; readonly result: HandlerResult }
  | { readonly status: 'DUPLICATE_IGNORED'; readonly stored: HandlerResult }
  | { readonly status: 'QUARANTINED'; readonly reason: string; readonly detail: string }
  | { readonly status: 'UNAVAILABLE'; readonly recipient: string }
  | { readonly status: 'DEADLINE_EXPIRED' }
  | { readonly status: 'CANCELLED' }
  | { readonly status: 'REJECTED'; readonly code: string; readonly detail: string };
export interface BusPort { send(raw: unknown): SendResult }

/** H-23: the real tool. Reachable only through WARDEN; one operationId per semantic effect. */
export interface CapabilityInvocation { readonly capabilityId: string; readonly version: string; readonly args: Json; readonly operationId: string }
export interface CapabilityAdapterPort { invoke(call: CapabilityInvocation): { readonly outcome: 'SUCCESS' | 'FAILURE' | 'UNKNOWN'; readonly receiptRef?: string } }
