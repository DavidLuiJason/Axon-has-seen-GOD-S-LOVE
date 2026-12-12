import React from 'react';

export interface PromotionPickerProps {
  moves: string[];
  onChoose: (move: string) => void;
}

const LABELS: Record<string, string> = {
  q: 'Queen',
  r: 'Rook',
  b: 'Bishop',
  n: 'Knight',
};

export const PromotionPicker: React.FC<PromotionPickerProps> = ({ moves, onChoose }) => {
  const options = ['q', 'r', 'b', 'n'].map((suffix) => moves.find((move) => move.endsWith(suffix))).filter((move): move is string => Boolean(move));
  if (!options.length) return null;
  return (
    <div className="space-y-2" role="group" aria-label="Choose a promotion">
      <p className="text-sm text-[#ECECEC]">Choose what your pawn becomes</p>
      <div className="grid grid-cols-2 gap-2">
        {options.map((move) => {
          const suffix = move.slice(-1);
          return (
            <button
              key={suffix}
              id={`board-promotion-${suffix}`}
              type="button"
              onClick={() => onChoose(move)}
              className="min-h-[44px] border border-white/10 rounded-lg text-sm text-[#ECECEC] hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E85A3C]"
            >
              {LABELS[suffix]}
            </button>
          );
        })}
      </div>
    </div>
  );
};
