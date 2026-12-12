import React from 'react';
import type { HeapsModel } from '../playTypes';

interface HeapsProps {
  model: HeapsModel;
  onChoose: (choice: string) => void;
}

export const Heaps: React.FC<HeapsProps> = ({ model, onChoose }) => (
  <div className="space-y-5">
    <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-[#ECECEC]">{model.prompt}</p>
    <div className="grid grid-cols-3 gap-2">
      {model.heaps.map((count, index) => (
        <button
          key={index}
          type="button"
          data-testid={`games-heap-${index}`}
          onClick={() => onChoose(String(index + 1))}
          className="min-h-20 rounded-lg border border-white/15 bg-transparent px-2 py-3 text-center text-sm text-[#ECECEC] hover:border-[#E85A3C]"
        >
          <span className="block text-xs text-[#9A9B9F]">Heap {index + 1}</span>
          <span className="mt-1 block text-2xl font-semibold">{count}</span>
        </button>
      ))}
    </div>
    <button type="button" data-testid="games-heap-none" onClick={() => onChoose('0')} className="min-h-11 w-full rounded-lg border border-white/15 px-4 py-3 text-sm text-[#ECECEC] hover:border-[#E85A3C]">No winning move</button>
  </div>
);

export default Heaps;
