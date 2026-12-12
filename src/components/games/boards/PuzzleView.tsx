import React, { useEffect, useRef, useState } from 'react';
import { checkPuzzleMove, moveWords } from '../../../games';
import type { BoardView as BoardViewType } from '../../../games';
import { ErrorLine, OptionsDisclosure } from '../../tools/ToolParts';
import { BoardGrid } from './BoardGrid';
import { PromotionPicker } from './PromotionPicker';

type PuzzleRound = Parameters<typeof checkPuzzleMove>[0];
type PuzzleFeedback = ReturnType<typeof checkPuzzleMove>;

export interface PuzzleViewProps {
  round: PuzzleRound;
  onResult: (result: { correct: boolean }) => void;
  onNext: () => void;
  onExit: () => void;
}

export const PuzzleView: React.FC<PuzzleViewProps> = ({ round, onResult, onNext, onExit }) => {
  const [taps, setTaps] = useState<string[]>([]);
  const [selectedMove, setSelectedMove] = useState<string | null>(null);
  const [promotionMoves, setPromotionMoves] = useState<string[] | null>(null);
  const [feedback, setFeedback] = useState<PuzzleFeedback | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reportedRef = useRef(false);

  const origins = [...new Set(round.legal.map((move) => move.slice(0, 2)))];
  const destinations = taps.length === 1
    ? [...new Set(round.legal.filter((move) => move.slice(0, 2) === taps[0]).map((move) => move.slice(2, 4)))]
    : origins;
  const view: BoardViewType = round.view;

  useEffect(() => {
    if (!feedback || reportedRef.current) return;
    reportedRef.current = true;
    onResult({ correct: feedback.correct });
  }, [feedback, onResult]);

  const handleSquareTap = (square: string) => {
    if (feedback || promotionMoves || error) return;
    const sequence = [...taps, square];
    const matching = round.legal.filter((move) => {
      const path = [move.slice(0, 2), move.slice(2, 4)];
      return sequence.every((tap, index) => path[index] === tap);
    });
    const complete = matching.filter((move) => sequence.length === 2 && move.length >= 4);
    const partial = matching.filter((move) => sequence.length < 2);

    if (complete.length === 1) {
      setTaps(sequence);
      setSelectedMove(complete[0]!);
      return;
    }
    if (complete.length > 1) {
      setTaps(sequence);
      setPromotionMoves(complete);
      return;
    }
    if (partial.length > 0) {
      setTaps(sequence);
      setSelectedMove(null);
      return;
    }
    if (origins.includes(square)) {
      setTaps([square]);
      setSelectedMove(null);
    } else {
      setTaps([]);
      setSelectedMove(null);
    }
  };

  const handleCheck = () => {
    if (!selectedMove || feedback) return;
    try {
      setFeedback(checkPuzzleMove(round, selectedMove));
    } catch (caught) {
      setError(caught instanceof RangeError ? 'This puzzle could not be checked. You can leave it.' : 'This puzzle could not be checked. You can leave it.');
    }
  };

  const handleNext = () => onNext();
  const handleExit = () => onExit();
  const moveEntry = selectedMove ? `Move selected: ${moveWords(selectedMove)}` : taps.length === 1 ? `From ${taps[0]}. Choose a destination.` : 'Tap a piece, then its destination.';

  return (
    <div className="space-y-4">
      <p id="board-question" className="text-sm leading-relaxed text-[#ECECEC]">{round.prompt}</p>
      <p className="text-xs text-[#ECECEC]/60">{moveEntry}</p>
      <BoardGrid
        view={view}
        gameId="chess"
        onSquareTap={handleSquareTap}
        disabled={Boolean(feedback) || Boolean(promotionMoves) || Boolean(error)}
        legalSquares={feedback ? [] : destinations}
        tappedSquares={taps}
      />
      {promotionMoves && !feedback && (
        <PromotionPicker
          moves={promotionMoves}
          onChoose={(move) => {
            setSelectedMove(move);
            setPromotionMoves(null);
          }}
        />
      )}
      {error && (
        <div className="space-y-2">
          <ErrorLine message={error} />
          <button id="board-exit" type="button" onClick={handleExit} className="min-h-[44px] px-4 text-sm text-[#ECECEC]/65">Exit</button>
        </div>
      )}
      {!feedback && !error && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            id="board-check"
            type="button"
            onClick={handleCheck}
            disabled={!selectedMove}
            className="min-h-[44px] px-5 rounded-lg bg-[#E85A3C] text-[#121315] text-sm font-medium disabled:opacity-40"
          >
            Check my move
          </button>
          <button id="board-exit" type="button" onClick={handleExit} className="min-h-[44px] px-4 rounded-lg text-sm text-[#ECECEC]/65">Exit</button>
        </div>
      )}
      {feedback && (
        <div id="board-feedback" className="space-y-3" aria-live="polite">
          <p className="text-base font-medium text-[#ECECEC]">{feedback.correct ? 'Correct' : 'Not quite'}</p>
          <p className="text-sm text-[#ECECEC]">{feedback.explanation}</p>
          <p className="text-sm text-[#ECECEC]/65">A move that works: {feedback.expected}.</p>
          <button id="board-next" type="button" onClick={handleNext} className="min-h-[44px] w-full rounded-lg bg-[#E85A3C] px-5 py-2.5 text-sm font-medium text-[#121315]">Next</button>
          <button id="board-exit" type="button" onClick={handleExit} className="min-h-[44px] px-4 text-sm text-[#ECECEC]/65">Exit</button>
          <OptionsDisclosure title="Show how to think about it">
            <p className="text-sm text-[#ECECEC] leading-relaxed">{round.rule}</p>
            <ol className="list-decimal pl-5 space-y-1 text-sm leading-relaxed text-[#ECECEC]/65">
              {round.steps.map((step, index) => <li key={index}>{step}</li>)}
            </ol>
          </OptionsDisclosure>
        </div>
      )}
    </div>
  );
};
