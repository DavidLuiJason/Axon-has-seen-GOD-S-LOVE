import React from 'react';
import { Check } from 'lucide-react';
import { MASTERY_MIN_ACCURACY, MASTERY_MIN_PLAYS } from '../../games';
import type { GameRecord } from '../../games';

export interface TierPickerProps {
  selectedTier: number;
  suggestedTier: number;
  record?: GameRecord;
  onChange: (tier: number) => void;
}

export const TierPicker: React.FC<TierPickerProps> = ({
  selectedTier,
  suggestedTier,
  record,
  onChange,
}) => (
  <section className="space-y-2" aria-label="Choose a tier">
    <div className="grid grid-cols-5 gap-2">
      {Array.from({ length: 15 }, (_, index) => {
        const tier = index + 1;
        const tierRecord = record?.tiers[String(tier)];
        const mastered = Boolean(
          tierRecord &&
          tierRecord.plays >= MASTERY_MIN_PLAYS &&
          tierRecord.correct / tierRecord.plays >= MASTERY_MIN_ACCURACY,
        );
        const selected = selectedTier === tier;
        const suggested = suggestedTier === tier;

        return (
          <button
            key={tier}
            id={`games-tier-${tier}`}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(tier)}
            className={`relative flex min-h-[48px] items-center justify-center gap-1 rounded-lg border px-1 text-sm font-medium transition-colors ${
              selected
                ? 'border-[#E85A3C] bg-[#E85A3C]/10 text-[#ECECEC] ring-1 ring-[#E85A3C]'
                : suggested
                  ? 'border-[#E85A3C]/65 text-[#ECECEC] ring-1 ring-[#E85A3C]/70'
                  : 'border-white/10 text-[#ECECEC]/75 hover:bg-white/5'
            }`}
          >
            <span>{tier}</span>
            {mastered && <Check size={12} aria-label="Mastered" className="text-[#E85A3C]" />}
          </button>
        );
      })}
    </div>
    <p className="text-xs text-[#ECECEC]/60">
      Suggested: Tier {suggestedTier}
    </p>
  </section>
);

export default TierPicker;
