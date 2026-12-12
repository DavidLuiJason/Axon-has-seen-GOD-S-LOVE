import React, { useLayoutEffect, useRef, useState } from 'react';
import type { BoardView } from '../../../games';
import { Pieces } from './Pieces';

export interface BoardGridProps {
  view: BoardView;
  gameId: string;
  onSquareTap: (sq: string) => void;
  disabled?: boolean;
  flip?: boolean;
  legalSquares?: string[];
  tappedSquares?: string[];
  hintSquares?: string[];
}

export const BoardGrid: React.FC<BoardGridProps> = ({
  view, gameId, onSquareTap, disabled = false, flip = false,
  legalSquares = [], tappedSquares = [], hintSquares = [],
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(320);

  useLayoutEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const measure = () => setContainerWidth(node.getBoundingClientRect().width || 320);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width && width > 0) setContainerWidth(width);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const cols = view.cols;
  const cell = Math.max(1, Math.floor(Math.min(containerWidth, 480) / cols));
  const squares = flip ? [...view.squares].reverse() : view.squares;
  const isReversi = gameId === 'reversi';

  return (
    <div ref={containerRef} className="w-full min-w-0 overflow-hidden flex justify-center" aria-label={`${gameId} board`}>
      <div
        className="grid shrink-0 overflow-hidden rounded-sm"
        style={{ gridTemplateColumns: `repeat(${cols}, ${cell}px)`, width: cols * cell }}
        role="group"
        aria-label="Game board"
      >
        {squares.map((square, index) => {
          const row = Math.floor(index / cols);
          const col = index % cols;
          const isTappable = !disabled;
          const selected = tappedSquares.includes(square.sq);
          const legal = legalSquares.includes(square.sq);
          const hinted = hintSquares.includes(square.sq);
          const last = view.lastMove.includes(square.sq);
          const checked = view.checkSquare === square.sq;
          const pieceName = square.piece
            ? gameId === 'hex' && square.piece === 'red' ? 'orange stone'
              : gameId === 'hex' && square.piece === 'blue' ? 'light stone'
                : (view.legend[square.piece] ?? 'piece').toLowerCase()
            : 'empty';
          const squareTone = isReversi
            ? 'bg-white/[0.035] border border-white/10'
            : square.dark ? 'bg-white/[0.08]' : 'bg-white/[0.03]';
          const highlight = hinted ? 'bg-[#E85A3C]/20' : last ? 'bg-[#E85A3C]/12' : squareTone;
          const ring = selected || checked ? 'ring-2 ring-inset ring-[#E85A3C]' : '';
          return (
            <button
              key={square.sq}
              id={`board-square-${square.sq}`}
              type="button"
              disabled={!isTappable}
              onClick={() => onSquareTap(square.sq)}
              aria-label={`${square.sq}, ${pieceName}`}
              aria-pressed={selected}
              className={`relative flex items-center justify-center min-w-0 p-0 ${highlight} ${ring} disabled:cursor-default focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E85A3C]`}
              style={{ width: cell, height: cell, transitionDuration: '120ms' }}
            >
              <span className="absolute left-[2px] top-[1px] text-[9px] leading-none text-[#ECECEC]/40 pointer-events-none">{col === 0 ? square.sq.slice(-1) : ''}</span>
              <span className="absolute right-[2px] bottom-[1px] text-[9px] leading-none text-[#ECECEC]/40 pointer-events-none">{row === view.rows - 1 ? square.sq[0] : ''}</span>
              {square.piece && <Pieces code={square.piece} legend={view.legend} gameId={gameId} />}
              {legal && !selected && <span className="absolute h-2 w-2 rounded-full bg-[#E85A3C]/60 pointer-events-none" />}
              {last && <span className="absolute inset-[3px] rounded-sm border border-[#E85A3C]/55 pointer-events-none" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};
