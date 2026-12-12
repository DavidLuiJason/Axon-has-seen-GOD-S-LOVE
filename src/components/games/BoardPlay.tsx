import React, { useEffect, useState } from 'react';
import {
  BOARD_GAME_IDS,
  BOARD_NOTES,
  boardModeOf,
  isBoardGame,
  startBoardRound,
} from '../../games';
import type { BoardRound } from '../../games';
import { ErrorLine } from '../tools/ToolParts';
import { ToolScreenShell } from '../tools/ToolScreenShell';
import { MatchView } from './boards/MatchView';
import { PuzzleView } from './boards/PuzzleView';
import { RecallView } from './boards/RecallView';

/** S3's board view contract. The existing S2 playTypes.ts is intentionally left untouched. */
export interface PlayViewProps {
  gameId: string;
  gameName: string;
  tier: number;
  level: number;
  relaxed: boolean;
  onResult: (r: { correct: boolean }) => void;
  onExit: () => void;
}

const seedNow = (): number => Date.now() % 2147483647;

export const BoardPlay: React.FC<PlayViewProps> = ({
  gameId, gameName, tier, level, relaxed, onResult, onExit,
}) => {
  const [seed, setSeed] = useState<number>(seedNow);
  const [roundNumber, setRoundNumber] = useState(0);
  const [round, setRound] = useState<BoardRound | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const validId = isBoardGame(gameId);

  useEffect(() => {
    if (!validId) {
      setRound(null);
      setLoadError('There is no board for this game. You can go back.');
      return;
    }
    try {
      const started = startBoardRound(gameId, tier, level, seed);
      setRound(started);
      setLoadError(null);
    } catch (caught) {
      setRound(null);
      setLoadError(caught instanceof RangeError
        ? 'This board is not available at that level. You can go back.'
        : 'This board could not be opened. You can go back.');
    }
  }, [gameId, tier, level, seed, validId, roundNumber]);

  const startAgain = () => {
    setRound(null);
    setLoadError(null);
    setRoundNumber((current) => current + 1);
    setSeed(seedNow());
  };

  const shell = (children: React.ReactNode) => (
    <ToolScreenShell
      toolName={gameName}
      tagline={`TIER ${tier} · LEVEL ${level}`}
      onBack={onExit}
      onLogoClick={onExit}
    >
      <div id="board-root" className="space-y-4 min-w-0">
        <p className="text-xs leading-relaxed text-[#ECECEC]/55">{validId ? BOARD_NOTES[gameId] : 'Board game'}</p>
        {children}
      </div>
    </ToolScreenShell>
  );

  if (loadError) {
    return shell(
      <div className="space-y-3">
        <ErrorLine message={loadError} />
        <button id="board-exit" type="button" onClick={onExit} className="min-h-[44px] px-4 rounded-lg text-sm text-[#ECECEC]/70">Exit</button>
      </div>,
    );
  }

  if (!round) return shell(<p className="text-sm text-[#ECECEC]/65">Loading board…</p>);

  if (round.kind === 'board-match') {
    if (boardModeOf(gameId as (typeof BOARD_GAME_IDS)[number]) !== 'match') {
      return shell(<ErrorLine message="This board is not available right now. You can go back." />);
    }
    return shell(
      <MatchView
        key={`${gameId}-${tier}-${level}-${seed}-${roundNumber}`}
        round={round}
        onResult={onResult}
        onNext={startAgain}
        onExit={onExit}
      />,
    );
  }

  if (round.kind === 'board-puzzle') {
    return shell(
      <PuzzleView
        key={`${gameId}-${tier}-${level}-${seed}-${roundNumber}`}
        round={round}
        onResult={onResult}
        onNext={startAgain}
        onExit={onExit}
      />,
    );
  }

  if (round.kind === 'board-recall' || round.kind === 'board-blindfold') {
    return shell(
      <RecallView
        key={`${gameId}-${tier}-${level}-${seed}-${roundNumber}`}
        round={round}
        relaxed={relaxed}
        onResult={onResult}
        onNext={startAgain}
        onExit={onExit}
      />,
    );
  }

  return shell(<ErrorLine message="This board is not available right now. You can go back." />);
};

export default BoardPlay;
