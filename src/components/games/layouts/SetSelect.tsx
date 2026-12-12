import React from 'react';
import type { PlayItem, SetSelectModel } from '../playTypes';

interface SetSelectProps {
  model: SetSelectModel;
  showMemory: boolean;
  selected: PlayItem[];
  onToggle: (item: PlayItem) => void;
  onCheck: () => void;
}

export const SetSelect: React.FC<SetSelectProps> = ({ model, showMemory, selected, onToggle, onCheck }) => (
  <div className="space-y-5">
    {showMemory ? (
      <div className="space-y-3" aria-live="polite">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#9A9B9F]">Memorise</p>
        <div className="flex flex-wrap gap-3 text-2xl font-semibold text-[#ECECEC]">
          {model.memorize.map((item, index) => <span key={`${String(item)}-${index}`}>{String(item)}</span>)}
        </div>
      </div>
    ) : (
      <>
        <p data-testid="games-question" className="text-base leading-relaxed text-[#ECECEC]">{model.question}</p>
        {model.secondList && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9A9B9F]">Second list</p>
            <div className="flex flex-wrap gap-2">
              {model.secondList.map((item, index) => <span key={`${String(item)}-${index}`} className="rounded-md border border-white/10 px-3 py-2 text-sm text-[#ECECEC]">{String(item)}</span>)}
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          {model.options.map((item, index) => {
            const active = selected.some((entry) => entry === item);
            return (
              <button
                key={`${String(item)}-${index}`}
                type="button"
                data-testid={`games-option-${index}`}
                aria-pressed={active}
                onClick={() => onToggle(item)}
                className={`min-h-12 rounded-lg border px-3 py-2 text-sm ${active ? 'border-[#E85A3C] bg-[#E85A3C]/15 text-white' : 'border-white/15 bg-transparent text-[#ECECEC]'}`}
              >{String(item)}</button>
            );
          })}
        </div>
        <button type="button" data-testid="games-check" onClick={onCheck} className="min-h-11 rounded-lg bg-[#E85A3C] px-5 py-2.5 text-sm font-semibold text-white">Check</button>
      </>
    )}
  </div>
);

export default SetSelect;
