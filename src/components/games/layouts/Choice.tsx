import React from 'react';
import type { ChoiceModel } from '../playTypes';

interface ChoiceProps {
  model: ChoiceModel;
  onChoose: (option: string) => void;
}

export const Choice: React.FC<ChoiceProps> = ({ model, onChoose }) => (
  <div className="space-y-5">
    <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-[#ECECEC]">{model.prompt}</p>
    {model.question && <p data-testid="games-question" className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[#B8B9BC]">{model.question}</p>}
    <div className="space-y-2">
      {model.options.map((option, index) => (
        <button
          key={`${option}-${index}`}
          type="button"
          data-testid={`games-option-${index}`}
          onClick={() => onChoose(option)}
          className="min-h-12 w-full rounded-lg border border-white/15 bg-transparent px-4 py-3 text-left text-sm leading-relaxed text-[#ECECEC] hover:border-[#E85A3C]"
        >{option}</button>
      ))}
    </div>
  </div>
);

export default Choice;
