import React from 'react';
import type { ImagineModel } from '../playTypes';

interface ImagineProps {
  model: ImagineModel;
  note: string;
  onNoteChange: (value: string) => void;
  onDone: () => void;
}

const shapeClass = (type: string) => {
  const normalized = type.toLowerCase();
  if (normalized.includes('square') || normalized.includes('box')) return 'rounded-sm';
  if (normalized.includes('triangle')) return 'rounded-none rotate-45';
  if (normalized.includes('line')) return 'h-1 rounded-sm';
  return 'rounded-full';
};

export const Imagine: React.FC<ImagineProps> = ({ model, note, onNoteChange, onDone }) => (
  <div className="space-y-5">
    <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-[#ECECEC]">{model.prompt}</p>
    <div className="flex min-h-40 flex-wrap content-center justify-center gap-3 rounded-lg border border-white/10 bg-[#17181B] p-5" aria-label={`${model.visual.count} ${model.visual.type} shapes`}>
      {Array.from({ length: Math.max(0, model.visual.count) }, (_, index) => (
        <span key={index} className={`h-5 w-5 border border-[#E85A3C] bg-[#E85A3C]/35 ${shapeClass(model.visual.type)}`} />
      ))}
    </div>
    <label htmlFor="games-imagine-note" className="block space-y-2 text-xs font-semibold uppercase tracking-wider text-[#9A9B9F]">
      Your notes (optional)
      <textarea
        id="games-imagine-note"
        value={note}
        onChange={(event) => onNoteChange(event.target.value)}
        rows={3}
        className="w-full rounded-lg border border-white/15 bg-[#191A1D] px-3 py-3 text-sm font-normal normal-case tracking-normal text-[#ECECEC] outline-none focus:border-[#E85A3C]"
      />
    </label>
    <p className="text-xs text-[#8E9094]">This is an open exercise. There is no score or correct answer.</p>
    <button type="button" data-testid="games-done" onClick={onDone} className="min-h-11 rounded-lg bg-[#E85A3C] px-5 py-2.5 text-sm font-semibold text-white">Done</button>
  </div>
);

export default Imagine;
