import React from 'react';
import type { Round } from '../../../games';
import type { RoundFeedback } from '../playTypes';

interface FeedbackProps {
  feedback: RoundFeedback;
  round: Round;
  onNext: () => void;
}

export const Feedback: React.FC<FeedbackProps> = ({ feedback, round, onNext }) => (
  <section data-testid="games-feedback" className="space-y-4 border-t border-white/10 pt-5" aria-live="polite">
    <h3 data-testid="games-feedback-verdict" className={`text-lg font-semibold ${feedback.correct ? 'text-[#A9D8B5]' : 'text-[#E6A99B]'}`}>
      {feedback.correct ? 'Correct' : 'Not quite'}
    </h3>
    <div className="space-y-1">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#9A9B9F]">Expected answer</p>
      <p data-testid="games-feedback-expected" className="whitespace-pre-wrap break-words text-sm text-[#ECECEC]">{feedback.expected || 'No answer was required.'}</p>
    </div>
    <div className="space-y-1">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#9A9B9F]">Explanation</p>
      <p data-testid="games-feedback-explanation" className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[#B8B9BC]">{feedback.explanation || 'No further explanation is available for this round.'}</p>
    </div>
    {round.rule && (
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#9A9B9F]">Rule</p>
        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[#B8B9BC]">{String(round.rule)}</p>
      </div>
    )}
    {Array.isArray(round.steps) && round.steps.length > 0 && (
      <ol className="list-decimal space-y-1 pl-5 text-sm leading-relaxed text-[#B8B9BC]">
        {round.steps.map((step: string, index: number) => <li key={index}>{step}</li>)}
      </ol>
    )}
    <button type="button" data-testid="games-next" onClick={onNext} className="min-h-11 rounded-lg bg-[#E85A3C] px-5 py-2.5 text-sm font-semibold text-white">Next round</button>
  </section>
);

export default Feedback;
