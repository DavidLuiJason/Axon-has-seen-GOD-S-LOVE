import { useSyncExternalStore } from 'react';
import type { AxonElementRisk, AxonSessionState } from '../../web/axonSessionTypes.ts';
import type { AxonPendingApproval } from '../../web/axonWebAgent.ts';
import { MOCK_AXON_SESSIONS, type MockAxonSessionState } from './mockAxonSession.ts';

export interface WebOwnerPanelState extends MockAxonSessionState {}

let state: WebOwnerPanelState = MOCK_AXON_SESSIONS.idle;
const listeners = new Set<() => void>();

function emit(): void { for (const listener of listeners) listener(); }
function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function getWebOwnerPanelSnapshot(): WebOwnerPanelState { return state; }

export function useWebOwnerPanelState(): WebOwnerPanelState {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

export function setWebOwnerPanelState(next: Partial<WebOwnerPanelState>): void {
  state = { ...state, ...next };
  emit();
}

export function setWebOwnerPanelSession(session: AxonSessionState | null, pending: readonly AxonPendingApproval[] = [], budgetExhausted = false): void {
  setWebOwnerPanelState({ session, pending, budgetExhausted });
}

export function riskForApproval(approvalId: string): AxonElementRisk {
  const approval = state.pending.find((item) => item.approvalId === approvalId);
  if (!approval) return 'none';
  if (approval.functionId === 'page.submit') return 'submit';
  if (approval.functionId === 'accounts.startSignIn' || approval.functionId === 'page.signIn') return 'sign-in';
  if (approval.functionId === 'autofill.payment' || approval.functionId === 'page.pay') return 'payment';
  return 'none';
}

// The real connection to AXON comes later; these handlers only update this mock store.
export function approveWebOwnerAction(approvalId: string): void {
  setWebOwnerPanelState({ pending: state.pending.filter((item) => item.approvalId !== approvalId) });
}
export function denyWebOwnerAction(approvalId: string): void { approveWebOwnerAction(approvalId); }
export function allowMoreWebOwnerSteps(steps: number): void {
  if (!Number.isInteger(steps) || steps < 1) return;
  setWebOwnerPanelState({ budgetExhausted: false });
}
export function takeOverWebOwnerSession(): void {
  setWebOwnerPanelState({ session: null, pending: [], budgetExhausted: false });
}
export function stopWebOwnerSession(): void {
  setWebOwnerPanelState({ session: state.session ? { ...state.session, active: false, pending: false } : null, pending: [], budgetExhausted: false });
}
