import type { AxonElementRisk } from '../../web/axonSessionTypes.ts';
import type { AxonSessionState } from '../../web/axonSessionTypes.ts';

export type OwnerPanelButton = 'allow' | 'deny' | 'take-over';

export function statusLine(session: AxonSessionState | null, pendingCount: number): string {
  if (!session?.active) return 'AXON is not browsing';
  if (pendingCount > 0) return 'AXON is waiting for you';
  return 'AXON is browsing';
}

export function riskLabel(risk: AxonElementRisk): string {
  switch (risk) {
    case 'submit': return 'Needs your OK';
    case 'sign-in':
    case 'payment': return 'You must do this yourself';
    default: return 'No extra approval needed';
  }
}

export function allowedButtons(risk: AxonElementRisk): readonly OwnerPanelButton[] {
  if (risk === 'submit') return ['allow', 'deny'];
  if (risk === 'sign-in' || risk === 'payment') return ['take-over', 'deny'];
  return ['deny'];
}
