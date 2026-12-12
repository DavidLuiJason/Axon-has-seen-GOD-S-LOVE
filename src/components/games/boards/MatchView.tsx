import React, { useEffect, useRef, useState } from 'react';
import {
  aiMove,
  hint,
  humanToMove,
  matchLegalMoves,
  matchOutcome,
  matchView,
  playHuman,
  resign,
  tapCandidates,
} from '../../../games';
import type { BoardView as BoardViewType } from '../../../games';
import { ErrorLine, OptionsDisclosure } from '../../tools/ToolParts';
import { BoardGrid } from './BoardGrid';
import { GoBoard } from './GoBoard';
import { HexBoard } from './HexBoard';
import { PromotionPicker } from './PromotionPicker';
import { StatusBar } from './StatusBar';

export type MatchRound = Parameters<typeof matchView>[0];

export interface MatchViewProps {
  round: MatchRound;
  onResult: (result: { correct: boolean }) => void;
  onNext: () => void;
  onExit: () => void;
}

function hintedTapPath(match: MatchRound, move: string): string[] {
  const search = (taps: string[], depth: number): string[] | null => {
    const candidates = tapCandidates(match, taps);
    if (candidates.complete.includes(move)) return taps;
    if (depth >= 16) return null;
    for (const square of candidates.next) {
      const found = search([...taps, square], depth + 1);
      if (found) return found;
    }
    return null;
  };
  return search([], 0) ?? [];
}

const primaryClass = '!bg-[#E85A3C] !text-[#121315] hover:!bg-[#E85A3C]/90';

export const MatchView: React.FC<MatchViewProps> = ({ round, onResult, onNext, onExit }) => {
  const [match, setMatch] = useState<MatchRound>(round);
  const [taps, setTaps] = useState<string[]>([]);
  const [promotionMoves, setPromotionMoves] = useState<string[] | null>(null);
  const [hintSquares, setHintSquares] = useState<string[]>([]);
  const [resignConfirm, setResignConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const replyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reportedRef = useRef(false);

  const outcome = matchOutcome(match);
  const view = matchView(match);
  const waitingForAxon = !outcome.finished && !humanToMove(match);
  const legalMoves = matchLegalMoves(match);
  const tapInfo = tapCandidates(match, taps);
  const legalSquares = taps.length > 0
    ? tapInfo.next
    : ['go', 'reversi', 'hex'].includes(match.gameId)
      ? legalMoves.filter((move) => move !== 'pass')
      : tapCandidates(match, []).next;
  const isReversiForcedPass = match.gameId === 'reversi' && legalMoves.length === 1 && legalMoves[0] === 'pass';
  const showPass = ['go', 'reversi', 'hex'].includes(match.gameId) && legalMoves.includes('pass');

  const clearReplyTimer = () => {
    if (replyTimerRef.current !== null) {
      clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
  };
  const clearHintTimer = () => {
    if (hintTimerRef.current !== null) {
      clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }
    setHintSquares([]);
  };
  const clearTimers = () => {
    clearReplyTimer();
    clearHintTimer();
  };

  useEffect(() => {
    if (!waitingForAxon || error) return;
    clearReplyTimer();
    replyTimerRef.current = setTimeout(() => {
      replyTimerRef.current = null;
      try {
        const reply = aiMove(match);
        setMatch(reply.match);
      } catch (caught) {
        setError(caught instanceof RangeError ? 'AXON could not complete that move. You can leave this game.' : 'AXON could not make a move. You can leave this game.');
      }
    }, 400);
    return () => clearReplyTimer();
  }, [match, waitingForAxon, error]);

  useEffect(() => {
    if (!outcome.finished || reportedRef.current) return;
    reportedRef.current = true;
    clearTimers();
    onResult({ correct: outcome.correct });
  }, [outcome.finished, outcome.correct, onResult]);

  useEffect(() => () => {
    if (replyTimerRef.current !== null) clearTimeout(replyTimerRef.current);
    if (hintTimerRef.current !== null) clearTimeout(hintTimerRef.current);
    replyTimerRef.current = null;
    hintTimerRef.current = null;
  }, []);

  const finishHumanMove = (move: string) => {
    if (!humanToMove(match) || outcome.finished || waitingForAxon) return;
    try {
      clearHintTimer();
      const next = playHuman(match, move);
      setMatch(next);
      setTaps([]);
      setPromotionMoves(null);
      setResignConfirm(false);
    } catch (caught) {
      setTaps([]);
      setPromotionMoves(null);
      if (caught instanceof RangeError) setError('That move is not available now. You can leave this game.');
    }
  };

  const handleSquareTap = (square: string) => {
    if (waitingForAxon || outcome.finished || !humanToMove(match) || promotionMoves || error) return;
    const candidate = tapCandidates(match, [...taps, square]);
    if (candidate.complete.length === 1) {
      finishHumanMove(candidate.complete[0]!);
      return;
    }
    if (candidate.complete.length > 1) {
      setTaps([...taps, square]);
      setPromotionMoves(candidate.complete);
      return;
    }
    if (candidate.partial.length > 0) {
      setTaps([...taps, square]);
      return;
    }
    const starts = tapCandidates(match, [square]);
    if (starts.next.length > 0 || starts.partial.length > 0) setTaps([square]);
    else setTaps([]);
  };

  const handlePass = () => {
    if (!showPass || waitingForAxon || !humanToMove(match) || outcome.finished) return;
    finishHumanMove('pass');
  };

  const handleHint = () => {
    if (waitingForAxon || !humanToMove(match) || outcome.finished) return;
    try {
      const move = hint(match);
      const path = hintedTapPath(match, move);
      setHintSquares(path);
      if (hintTimerRef.current !== null) clearTimeout(hintTimerRef.current);
      hintTimerRef.current = setTimeout(() => {
        hintTimerRef.current = null;
        setHintSquares([]);
      }, 2000);
    } catch (caught) {
      if (caught instanceof RangeError) setError('A hint is not available right now. You can leave this game.');
    }
  };

  const handleResign = () => {
    clearTimers();
    setResignConfirm(false);
    setTaps([]);
    setPromotionMoves(null);
    setMatch(resign(match));
  };

  const handleExit = () => {
    clearTimers();
    onExit();
  };

  const handleNewGame = () => {
    clearTimers();
    onNext();
  };

  const renderBoard = (boardView: BoardViewType) => {
    const shared = {
      view: boardView,
      onSquareTap: handleSquareTap,
      disabled: waitingForAxon || outcome.finished || !humanToMove(match) || Boolean(error) || Boolean(promotionMoves) || isReversiForcedPass,
      legalSquares,
      tappedSquares: taps,
      hintSquares,
    };
    if (match.gameId === 'go') return <GoBoard {...shared} />;
    if (match.gameId === 'hex') return <HexBoard {...shared} />;
    return <BoardGrid {...shared} gameId={match.gameId} flip={match.humanSide === 1 && (match.gameId === 'chess' || match.gameId === 'draughts')} />;
  };

  const summary = outcome.summary.startsWith('Draw:')
    ? `${outcome.summary} A draw is not counted as a win.`
    : outcome.summary;

  return (
    <div className="space-y-4">
      <StatusBar view={view} gameId={match.gameId} thinking={waitingForAxon && !error} />
      {renderBoard(view)}
      {error && (
        <div className="space-y-2">
          <ErrorLine message={error} />
          <button id="board-exit" type="button" onClick={handleExit} className="min-h-[44px] px-4 rounded-lg text-sm text-[#ECECEC]/70">Exit</button>
        </div>
      )}

      {!outcome.finished && !error && (
        <>
          {promotionMoves && <PromotionPicker moves={promotionMoves} onChoose={finishHumanMove} />}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {showPass && (
                <button
                  id="board-pass"
                  type="button"
                  onClick={handlePass}
                  disabled={waitingForAxon || !humanToMove(match)}
                  className={`min-h-[44px] px-4 rounded-lg text-sm ${isReversiForcedPass ? primaryClass : 'border border-white/10 text-[#ECECEC]'} disabled:opacity-40`}
                >
                  {isReversiForcedPass ? 'No move for you: Pass' : 'Pass'}
                </button>
              )}
              <button id="board-hint" type="button" onClick={handleHint} disabled={waitingForAxon || !humanToMove(match)} className="min-h-[44px] px-4 rounded-lg border border-white/10 text-sm text-[#ECECEC] disabled:opacity-40">Hint</button>
              <button id="board-resign" type="button" onClick={() => setResignConfirm(true)} disabled={waitingForAxon || outcome.finished} className="min-h-[44px] px-4 rounded-lg border border-white/10 text-sm text-[#ECECEC] disabled:opacity-40">Resign</button>
              <button id="board-exit" type="button" onClick={handleExit} className="min-h-[44px] px-4 rounded-lg text-sm text-[#ECECEC]/65">Exit</button>
            </div>
            <p className="text-xs text-[#ECECEC]/50">Hints do not count against you.</p>
          </div>
          {resignConfirm && (
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Confirm resignation">
              <span className="text-sm text-[#ECECEC]">Are you sure?</span>
              <button id="board-resign-confirm" type="button" onClick={handleResign} className="min-h-[44px] px-4 rounded-lg bg-[#E85A3C] text-[#121315] text-sm font-medium">Resign</button>
              <button type="button" onClick={() => setResignConfirm(false)} className="min-h-[44px] px-4 rounded-lg border border-white/10 text-sm">Keep playing</button>
            </div>
          )}
        </>
      )}

      {outcome.finished && (
        <div id="board-feedback" className="space-y-3" aria-live="polite">
          <p className="text-base font-medium text-[#ECECEC]">{summary}</p>
          <button id="board-new-game" type="button" onClick={handleNewGame} className={`min-h-[44px] px-5 py-2.5 rounded-lg text-sm font-medium ${primaryClass}`}>Play again</button>
          <button id="board-exit" type="button" onClick={handleExit} className="min-h-[44px] px-4 text-sm text-[#ECECEC]/65">Exit</button>
        </div>
      )}

      <OptionsDisclosure title="How to play">
        <p className="text-sm leading-relaxed text-[#ECECEC]">{match.rule}</p>
        <ol className="list-decimal pl-5 space-y-1 text-sm leading-relaxed text-[#ECECEC]/65">
          {match.steps.map((step, index) => <li key={index}>{step}</li>)}
        </ol>
      </OptionsDisclosure>
    </div>
  );
};
