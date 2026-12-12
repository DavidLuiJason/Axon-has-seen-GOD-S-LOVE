import React from 'react';
import { summarize } from '../../games';
import type { GamesProgress } from '../../games';

export interface ProgressLineProps {
  progress: GamesProgress;
}

export const ProgressLine: React.FC<ProgressLineProps> = ({ progress }) => {
  const summary = summarize(progress);

  if (summary.gamesPlayed === 0 || summary.accuracy === null) {
    return (
      <p id="games-summary" className="text-xs leading-relaxed text-[#ECECEC]/55">
        Nothing played yet.
      </p>
    );
  }

  return (
    <p id="games-summary" className="text-xs leading-relaxed text-[#ECECEC]/55">
      You have played {summary.gamesPlayed} games, {summary.correct} correct ({Math.round(summary.accuracy * 100)}%).
    </p>
  );
};

export default ProgressLine;
