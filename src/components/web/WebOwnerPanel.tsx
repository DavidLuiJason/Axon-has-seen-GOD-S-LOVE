import React, { memo, useMemo } from 'react';
import type { AxonElementRisk, AxonSessionState } from '../../web/axonSessionTypes.ts';
import type { AxonPendingApproval } from '../../web/axonWebAgent.ts';
import { allowedButtons, riskLabel, statusLine } from './webOwnerPanelText';
import { WebSheetFrame } from './sheets/WebSheetFrame';

export interface WebOwnerPanelProps {
  session: AxonSessionState | null;
  pending: readonly AxonPendingApproval[];
  riskOf?: (approvalId: string) => AxonElementRisk;
  budgetExhausted?: boolean;
  onApprove: (id: string) => void;
  onDeny: (id: string) => void;
  onAllowMore: (steps: number) => void;
  onTakeOver: () => void;
  onStop: () => void;
  onClose: () => void;
}

interface ApprovalCardProps {
  approval: AxonPendingApproval;
  risk: AxonElementRisk;
  onApprove: (id: string) => void;
  onDeny: (id: string) => void;
  onTakeOver: () => void;
}

const ApprovalCard = memo<ApprovalCardProps>(({ approval, risk, onApprove, onDeny, onTakeOver }) => {
  const buttons = allowedButtons(risk);
  return (
    <article className="rounded-2xl border border-white/10 bg-[#141517] p-3.5 space-y-3">
      <div>
        <p className="text-sm font-medium leading-5 text-[#ECECEC]">{approval.prompt}</p>
        <p className="mt-1 text-[11px] text-[#9A9B9F]">{riskLabel(risk)}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {buttons.includes('allow') && <button type="button" onClick={() => onApprove(approval.approvalId)} className="min-h-11 rounded-xl bg-[#E85A3C] px-4 text-xs font-semibold text-white hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E85A3C]">Allow once</button>}
        {buttons.includes('take-over') && <button type="button" onClick={onTakeOver} className="min-h-11 rounded-xl bg-white/10 px-4 text-xs font-semibold text-[#ECECEC] hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60">Take over</button>}
        {buttons.includes('deny') && <button type="button" onClick={() => onDeny(approval.approvalId)} className="min-h-11 rounded-xl border border-white/10 px-4 text-xs font-semibold text-[#D0D2D6] hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60">Deny</button>}
      </div>
    </article>
  );
});
ApprovalCard.displayName = 'ApprovalCard';

function safeAddress(url?: string): string {
  if (!url) return 'No page address';
  try { return new URL(url).hostname; }
  catch { return 'Page address unavailable'; }
}

export const WebOwnerPanel: React.FC<WebOwnerPanelProps> = ({
  session, pending, riskOf, budgetExhausted = false, onApprove, onDeny,
  onAllowMore, onTakeOver, onStop, onClose,
}) => {
  const rows = useMemo(() => pending.map((approval) => ({
    approval,
    risk: riskOf?.(approval.approvalId) ?? 'none' as AxonElementRisk,
  })), [pending, riskOf]);
  const status = statusLine(session, pending.length);

  return (
    <WebSheetFrame title="AXON in the browser" onClose={onClose} footer={
      <div className="flex gap-2">
        <button type="button" onClick={onTakeOver} className="min-h-11 flex-1 rounded-xl border border-white/10 bg-white/5 px-3 text-xs font-semibold text-[#ECECEC] hover:bg-white/10">Take over</button>
        <button type="button" onClick={onStop} className="min-h-11 flex-1 rounded-xl bg-[#E85A3C] px-3 text-xs font-semibold text-white hover:brightness-110">Stop</button>
      </div>
    }>
      <div className="space-y-4 p-4">
        <section className="rounded-2xl border border-white/10 bg-[#141517] p-3.5">
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${session?.active ? 'bg-[#E85A3C]' : 'bg-[#7A7C82]'}`} />
            <p className="text-xs font-semibold text-[#ECECEC]">{status}</p>
          </div>
          <p className="mt-3 truncate text-sm font-medium text-[#ECECEC]">{session?.title || 'No page open'}</p>
          <p className="mt-1 truncate text-[11px] text-[#8E9094]">{safeAddress(session?.url)}</p>
          <p className="mt-2 text-[11px] text-[#9A9B9F]">steps used: {session?.actionCount ?? 0}</p>
        </section>

        {rows.length > 0 && <section className="space-y-2.5">
          <h3 className="text-xs font-semibold text-[#D0D2D6]">Waiting for your decision</h3>
          {rows.map(({ approval, risk }) => <ApprovalCard key={approval.approvalId} approval={approval} risk={risk} onApprove={onApprove} onDeny={onDeny} onTakeOver={onTakeOver} />)}
        </section>}

        {budgetExhausted && <button type="button" onClick={() => onAllowMore(5)} className="min-h-11 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-xs font-semibold text-[#ECECEC] hover:bg-white/10">Allow 5 more steps</button>}
      </div>
    </WebSheetFrame>
  );
};

export default WebOwnerPanel;
