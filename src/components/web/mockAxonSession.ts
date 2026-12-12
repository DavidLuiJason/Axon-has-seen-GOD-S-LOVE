import type { AxonSessionState } from '../../web/axonSessionTypes.ts';
import type { AxonPendingApproval } from '../../web/axonWebAgent.ts';

export interface MockAxonSessionState {
  session: AxonSessionState | null;
  pending: readonly AxonPendingApproval[];
  budgetExhausted: boolean;
}

const idle: MockAxonSessionState = { session: null, pending: [], budgetExhausted: false };
const browsing: MockAxonSessionState = {
  session: { active: true, actionCount: 3, lastAction: 'Read page', url: 'https://example.com', title: 'Example page' },
  pending: [], budgetExhausted: false,
};
const waitingForSubmit: MockAxonSessionState = {
  session: { active: true, actionCount: 4, lastAction: 'Reviewed page', url: 'https://example.com/contact', title: 'Contact us' },
  pending: [{ approvalId: 'mock-submit-1', functionId: 'page.submit', prompt: 'Submit this contact form?' }],
  budgetExhausted: false,
};
const waitingForSignIn: MockAxonSessionState = {
  session: { active: true, actionCount: 2, lastAction: 'Opened sign-in page', url: 'https://example.com/sign-in', title: 'Sign in' },
  pending: [{ approvalId: 'mock-sign-in-1', functionId: 'accounts.startSignIn', prompt: 'This page needs you to sign in.' }],
  budgetExhausted: false,
};
const budgetRanOut: MockAxonSessionState = {
  session: { active: true, actionCount: 40, lastAction: 'Read page', url: 'https://example.com/results', title: 'Search results' },
  pending: [], budgetExhausted: true,
};

export const MOCK_AXON_SESSIONS = Object.freeze({
  idle, browsing, 'waiting-for-submit': waitingForSubmit,
  'waiting-for-sign-in': waitingForSignIn, 'budget-ran-out': budgetRanOut,
});
