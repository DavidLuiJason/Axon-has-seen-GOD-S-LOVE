import React, { useLayoutEffect, useRef, useState } from 'react';
import type { BoardView } from '../../../games';
import { Pieces } from './Pieces';

export interface GoBoardProps {
  view: BoardView;
  onSquareTap: (sq: string) => void;
  disabled?: boolean;
  legalSquares?: string[];
  tappedSquares?: string[];
  hintSquares?: string[];
}

export const GoBoard: React.FC<GoBoardProps> = ({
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

  const cell = Math.max(1, Math.floor(Math.min(containerWidth, 480) / view.cols));
  const width = cell * view.cols;
  const height = cell * view.rows;
  const inset = cell / 2;
  const star = view.cols === 9 && view.rows === 9 ? [2, 4, 6] : [];

  return (
    <div ref={containerRef} className="w-full min-w-0 overflow-hidden flex justify-center" aria-label="Go board">
      <div className="relative shrink-0" style={{ width, height }}>
        <svg className="absolute inset-0 pointer-events-none" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
          {Array.from({ length: view.rows }, (_, r) => (
            <line key={`r${r}`} x1={inset} y1={inset + r * cell} x2={width - inset} y2={inset + r * cell} stroke="#ECECEC" strokeOpacity="0.34" strokeWidth="1" />
          ))}
          {Array.from({ length: view.cols }, (_, c) => (
            <line key={`c${c}`} x1={inset + c * cell} y1={inset} x2={inset + c * cell} y2={height - inset} stroke="#ECECEC" strokeOpacity="0.34" strokeWidth="1" />
          ))}
          {star.map((r) => star.map((c) => <circle key={`${r}-${c}`} cx={inset + c * cell} cy={inset + r * cell} r={Math.max(1.5, cell * 0.045)} fill="#ECECEC" fillOpacity="0.45" />))}
        </svg>
        {view.squares.map((square, index) => {
          const row = Math.floor(index / view.cols);
          const col = index % view.cols;
          const selected = tappedSquares.includes(square.sq);
          const legal = legalSquares.includes(square.sq);
          const hinted = hintSquares.includes(square.sq);
          const last = view.lastMove.includes(square.sq);
          const name = square.piece ? (view.legend[square.piece] ?? 'stone').toLowerCase() : 'empty';
          return (
            <button
              key={square.sq}
              id={`board-square-${square.sq}`}
              type="button"
              disabled={disabled}
              onClick={() => onSquareTap(square.sq)}
              aria-label={`${square.sq}, ${name}`}
              aria-pressed={selected}
              className={`absolute flex items-center justify-center rounded-full p-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E85A3C] ${selected || last || hinted ? 'ring-2 ring-inset ring-[#E85A3C]' : ''}`}
              style={{ width: cell, height: cell, left: col * cell, top: row * cell, transitionDuration: '120ms' }}
            >
              {square.piece && <Pieces code={square.piece} legend={view.legend} gameId="go" />}
              {legal && !square.piece && <span className="h-2 w-2 rounded-full bg-[#E85A3C]/60" />}
              {hinted && <span className="absolute inset-[5px] rounded-full border border-[#E85A3C]/70" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};
