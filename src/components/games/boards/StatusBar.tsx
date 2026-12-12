import React from 'react';
import type { BoardView } from '../../../games';

export interface StatusBarProps {
  view: BoardView;
  gameId: string;
  thinking?: boolean;
}

export const StatusBar: React.FC<StatusBarProps> = ({ view, gameId, thinking = false }) => {
  const captured = gameId === 'chess' || gameId === 'draughts'
    ? view.captured.map((pieces, side) => {
      const sideName = gameId === 'chess'
        ? side === 0 ? 'White' : 'Black'
        : side === 0 ? 'Dark' : 'Light';
      const names = pieces.map((piece) => view.legend[piece] ?? piece).join(', ');
      return names ? `${sideName}: ${names}` : '';
    }).filter(Boolean)
    : [];

  const statusText = gameId === 'hex'
    ? view.statusText.replace(/\bRed\b/gi, 'Orange').replace(/\bBlue\b/gi, 'Light')
    : view.statusText;

  return (
    <div id="board-status" role="status" aria-live="polite" className="space-y-1">
      <p className="text-sm font-medium text-[#ECECEC]">{statusText}</p>
      {view.checkSquare && <p id="board-check" className="text-xs text-[#E85A3C]">Check</p>}
      {thinking && <p id="board-thinking" className="text-sm text-[#E85A3C]">AXON is thinking</p>}
      {captured.length > 0 && (
        <p className="text-xs leading-relaxed text-[#ECECEC]/55">Captured pieces · {captured.join(' · ')}</p>
      )}
    </div>
  );
};
