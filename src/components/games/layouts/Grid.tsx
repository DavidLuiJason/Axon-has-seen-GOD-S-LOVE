import React from 'react';
import type { GridModel } from '../playTypes';

interface GridProps {
  model: GridModel;
  showCells: boolean;
  tapped: number[];
  onToggle: (index: number) => void;
  onCheck: () => void;
}

export const Grid: React.FC<GridProps> = ({ model, showCells, tapped, onToggle, onCheck }) => {
  const cellCount = Math.max(0, model.size * model.size);
  return (
    <div className="space-y-4">
      <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-[#ECECEC]">{model.prompt}</p>
      <div className="mx-auto grid w-full max-w-[min(100%,22rem)] gap-1.5" style={{ gridTemplateColumns: `repeat(${model.size}, minmax(0, 1fr))` }}>
        {Array.from({ length: cellCount }, (_, index) => {
          const lit = showCells && model.litCells.includes(index);
          const chosen = tapped.includes(index);
          return (
            <button
              key={index}
              type="button"
              data-testid={`games-grid-cell-${index}`}
              aria-label={`Grid cell ${index + 1}`}
              aria-pressed={chosen}
              disabled={showCells}
              onClick={() => onToggle(index)}
              className={`aspect-square min-w-0 rounded-md border transition-colors ${lit ? 'border-[#E85A3C] bg-[#E85A3C]' : chosen ? 'border-[#E85A3C] bg-[#E85A3C]/30' : 'border-white/15 bg-[#1B1C1F]'}`}
            />
          );
        })}
      </div>
      {!showCells && <button type="button" data-testid="games-check" onClick={onCheck} className="min-h-11 rounded-lg bg-[#E85A3C] px-5 py-2.5 text-sm font-semibold text-white">Check</button>}
    </div>
  );
};

export default Grid;
