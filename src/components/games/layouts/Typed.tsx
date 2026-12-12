import React from 'react';
import type { TypedModel } from '../playTypes';

interface TypedProps {
  model: TypedModel;
  value: string;
  onChange: (value: string) => void;
  onCheck: () => void;
}

export const Typed: React.FC<TypedProps> = ({ model, value, onChange, onCheck }) => (
  <div className="space-y-5">
    <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-[#ECECEC]">{model.prompt}</p>
    {model.question && <p data-testid="games-question" className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[#B8B9BC]">{model.question}</p>}
    <label className="block space-y-2 text-xs font-semibold uppercase tracking-wider text-[#9A9B9F]" htmlFor="games-answer-input">
      Your answer
      <input
        id="games-answer-input"
        data-testid="games-answer-input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete="off"
        className="w-full min-h-12 rounded-lg border border-white/15 bg-[#191A1D] px-3 py-3 text-base font-normal normal-case tracking-normal text-[#ECECEC] outline-none focus:border-[#E85A3C]"
      />
    </label>
    <button type="button" data-testid="games-check" onClick={onCheck} className="min-h-11 rounded-lg bg-[#E85A3C] px-5 py-2.5 text-sm font-semibold text-white">Check</button>
  </div>
);

export default Typed;
