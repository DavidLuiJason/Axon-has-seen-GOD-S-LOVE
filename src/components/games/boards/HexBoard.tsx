import React, { useLayoutEffect, useRef, useState } from 'react';
import type { BoardView } from '../../../games';
import { Pieces } from './Pieces';

export interface HexBoardProps {
  view: BoardView;
  onSquareTap: (sq: string) => void;
  disabled?: boolean;
  legalSquares?: string[];
  tappedSquares?: string[];
  hintSquares?: string[];
}

export const HexBoard: React.FC<HexBoardProps> = ({
  view, onSquareTap, disabled = false, legalSquares = [], tappedSquares = [], hintSquares = [],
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

  // A staggered hex row needs half a cell of extra horizontal room, so size to that footprint.
  const cell = Math.max(1, Math.floor(Math.min(containerWidth, 480) / (view.cols + 0.5)));
  const width = cell * (view.cols + 0.5);
  const rowStep = cell * 0.75;
  const height = cell + (view.rows - 1) * rowStep;

  return (
    <div ref={containerRef} className="w-full min-w-0 overflow-hidden flex justify-center" aria-label="Hex board">
      <div className="relative shrink-0" style={{ width, height }}>
        {view.squares.map((square, index) => {
          const row = Math.floor(index / view.cols);
          const col = index % view.cols;
          const left = col * cell + (row % 2 ? cell / 2 : 0);
          const top = row * rowStep;
          const selected = tappedSquares.includes(square.sq);
          const legal = legalSquares.includes(square.sq);
          const hinted = hintSquares.includes(square.sq);
          const last = view.lastMove.includes(square.sq);
          const orange = square.piece === 'red';
          const light = square.piece === 'blue';
          const name = orange ? 'orange stone' : light ? 'light stone' : 'empty';
          return (
            <button
              key={square.sq}
              id={`board-square-${square.sq}`}
              type="button"
              disabled={disabled}
              onClick={() => onSquareTap(square.sq)}
              aria-label={`${square.sq}, ${name}`}
              aria-pressed={selected}
              className={`absolute flex items-center justify-center p-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E85A3C] ${selected || last || hinted ? 'ring-2 ring-inset ring-[#E85A3C]' : ''}`}
              style={{
                left, top, width: cell, height: cell,
                clipPath: 'polygon(50% 0%, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)',
                backgroundColor: orange ? '#E85A3C' : light ? '#ECECEC' : 'rgba(236,236,236,0.06)',
                border: '1px solid rgba(236,236,236,0.35)',
                transitionDuration: '120ms',
              }}
            >
              {square.piece && <Pieces code={square.piece} legend={view.legend} gameId="hex" />}
              {legal && !square.piece && <span className="h-2 w-2 rounded-full bg-[#E85A3C]/60" />}
            </button>
          );
        })}
        <div className="absolute left-0 right-0 top-0 h-[2px] bg-[#E85A3C]/80 pointer-events-none" />
        <div className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#E85A3C]/80 pointer-events-none" />
        <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-[#ECECEC]/75 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-[2px] bg-[#ECECEC]/75 pointer-events-none" />
      </div>
    </div>
  );
};
