import React, { useEffect, useRef, useState } from 'react';
import { checkRecall } from '../../../games';
import type { BoardView as BoardViewType } from '../../../games';
import { ErrorLine } from '../../tools/ToolParts';
import { BoardGrid } from './BoardGrid';
import { StatusBar } from './StatusBar';

type RecallRound = Parameters<typeof checkRecall>[0];
type RecallFeedback = ReturnType<typeof checkRecall>;

export interface RecallViewProps {
  round: RecallRound;
  relaxed: boolean;
  onResult: (result: { correct: boolean }) => void;
  onNext: () => void;
  onExit: () => void;
}

export const RecallView: React.FC<RecallViewProps> = ({ round, relaxed, onResult, onNext, onExit }) => {
  const duration = round.kind === 'board-recall' ? Math.round(round.memorizeMs * (relaxed ? 1.5 : 1)) : 0;
  const [visible, setVisible] = useState(round.kind === 'board-recall');
  const [barDraining, setBarDraining] = useState(false);
  const [feedback, setFeedback] = useState<RecallFeedback | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const memorizeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const barFrameRef = useRef<number | null>(null);
  const reportedRef = useRef(false);

  useEffect(() => {
    if (round.kind !== 'board-recall' || duration <= 0) return;
    setVisible(true);
    setBarDraining(false);
    barFrameRef.current = requestAnimationFrame(() => {
      barFrameRef.current = null;
      setBarDraining(true);
    });
    memorizeTimerRef.current = setTimeout(() => {
      memorizeTimerRef.current = null;
      setVisible(false);
    }, duration);
    return () => {
      if (memorizeTimerRef.current !== null) clearTimeout(memorizeTimerRef.current);
      if (barFrameRef.current !== null) cancelAnimationFrame(barFrameRef.current);
      memorizeTimerRef.current = null;
      barFrameRef.current = null;
    };
  }, [round, duration]);

  useEffect(() => {
    if (!feedback || reportedRef.current) return;
    reportedRef.current = true;
    onResult({ correct: feedback.correct });
  }, [feedback, onResult]);

  useEffect(() => () => {
    if (memorizeTimerRef.current !== null) clearTimeout(memorizeTimerRef.current);
    if (barFrameRef.current !== null) cancelAnimationFrame(barFrameRef.current);
    memorizeTimerRef.current = null;
    barFrameRef.current = null;
  }, []);

  const clearMemorizeTimer = () => {
    if (memorizeTimerRef.current !== null) {
      clearTimeout(memorizeTimerRef.current);
      memorizeTimerRef.current = null;
    }
    if (barFrameRef.current !== null) {
      cancelAnimationFrame(barFrameRef.current);
      barFrameRef.current = null;
    }
  };

  const choose = (choice: string) => {
    if (feedback || error) return;
    clearMemorizeTimer();
    setSelectedChoice(choice);
    try {
      setFeedback(checkRecall(round, choice));
    } catch (caught) {
      setError(caught instanceof RangeError ? 'This position could not be checked. You can leave it.' : 'This position could not be checked. You can leave it.');
    }
  };

  const handleNext = () => {
    clearMemorizeTimer();
    onNext();
  };
  const handleExit = () => {
    clearMemorizeTimer();
    onExit();
  };

  const isBlindfold = round.kind === 'board-blindfold';
  const boardView: BoardViewType | null = round.view;
  const questionReady = isBlindfold || !visible;

  return (
    <div className="space-y-4">
      {isBlindfold ? (
        <>
          <ol id="board-moves" className="list-decimal space-y-3 pl-6 text-base leading-relaxed text-[#ECECEC]">
            {round.moveLines.map((line, index) => <li key={index}>{line.replace(/^\d+\.\s*/, '')}</li>)}
          </ol>
          <p className="text-xs text-[#ECECEC]/55">Follow each move in your head. No board is shown.</p>
        </>
      ) : visible && boardView ? (
        <>
          <StatusBar view={boardView} gameId="chess" />
          <BoardGrid view={boardView} gameId="chess" onSquareTap={() => undefined} disabled />
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10" aria-label="Memorize time remaining">
            <div
              className="h-full origin-left bg-[#E85A3C]"
              style={{ width: '100%', transform: barDraining ? 'scaleX(0)' : 'scaleX(1)', transitionProperty: 'transform', transitionTimingFunction: 'linear', transitionDuration: `${duration}ms` }}
            />
          </div>
        </>
      ) : (
        <div className="min-h-[64px] flex items-center justify-center border border-white/10 bg-white/[0.03] rounded-lg text-sm text-[#ECECEC]/70">
          Position hidden
        </div>
      )}

      {questionReady && (
        <div className="space-y-3">
          <p id="board-question" className="text-base leading-relaxed text-[#ECECEC]">{round.question}</p>
          {!feedback && !error && (
            <div className="grid grid-cols-1 gap-2">
              {round.choices.map((choice, index) => (
                <button
                  key={`${choice}-${index}`}
                  id={`board-choice-${index}`}
                  type="button"
                  onClick={() => choose(choice)}
                  className={`min-h-[48px] w-full rounded-lg border px-4 py-3 text-left text-sm ${selectedChoice === choice ? 'border-[#E85A3C] bg-[#E85A3C]/10 text-[#ECECEC]' : 'border-white/10 text-[#ECECEC] hover:bg-white/5'}`}
                >
                  {choice}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="space-y-2">
          <ErrorLine message={error} />
          <button id="board-exit" type="button" onClick={handleExit} className="min-h-[44px] px-4 text-sm text-[#ECECEC]/65">Exit</button>
        </div>
      )}
      {feedback && (
        <div id="board-feedback" className="space-y-3" aria-live="polite">
          <p className="text-base font-medium text-[#ECECEC]">{feedback.correct ? 'Correct' : 'Not quite'}</p>
          <p className="text-sm text-[#ECECEC]">{feedback.explanation}</p>
          <p className="text-sm text-[#ECECEC]/65">Expected: {feedback.expected}</p>
          <button id="board-next" type="button" onClick={handleNext} className="min-h-[44px] w-full rounded-lg bg-[#E85A3C] px-5 py-2.5 text-sm font-medium text-[#121315]">Next</button>
          <button id="board-exit" type="button" onClick={handleExit} className="min-h-[44px] px-4 text-sm text-[#ECECEC]/65">Exit</button>
        </div>
      )}
      {!feedback && !error && <button id="board-exit" type="button" onClick={handleExit} className="min-h-[44px] px-4 text-sm text-[#ECECEC]/65">Exit</button>}
    </div>
  );
};
