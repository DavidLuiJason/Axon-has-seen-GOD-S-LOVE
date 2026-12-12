import React from 'react';
import { ChevronLeft } from 'lucide-react';
import {
  BOARD_NOTES,
  getGame,
  gameNote,
  isBoardGame,
  levelsInTier,
  recommendedTier,
} from '../../games';
import type { GamesProgress } from '../../games';
import { PrimaryButton, SegmentedChoice, SwitchRow } from '../tools/ToolParts';
import { TierPicker } from './TierPicker';

export type GamesMode = 'board' | 'learn';

export interface GamePageProps {
  gameId: string;
  progress: GamesProgress;
  tier: number;
  level: number;
  relaxed: boolean;
  mode: GamesMode;
  onBack: () => void;
  onTierChange: (tier: number) => void;
  onLevelChange: (level: number) => void;
  onRelaxedChange: (relaxed: boolean) => void;
  onModeChange: (mode: GamesMode) => void;
  onPlay: () => void;
}

export const GamePage: React.FC<GamePageProps> = ({
  gameId,
  progress,
  tier,
  level,
  relaxed,
  mode,
  onBack,
  onTierChange,
  onLevelChange,
  onRelaxedChange,
  onModeChange,
  onPlay,
}) => {
  const game = getGame(gameId);
  if (!game) {
    return (
      <div className="space-y-4">
        <BackButton onClick={onBack} />
        <p className="text-sm text-[#ECECEC]/65">Game not found.</p>
      </div>
    );
  }

  const record = progress.games[gameId];
  const tierRecord = record?.tiers[String(tier)];
  const levelCount = levelsInTier(gameId, tier);
  const suggestedTier = recommendedTier(progress, gameId);
  const boardGame = isBoardGame(gameId);
  const note = boardGame
    ? `${BOARD_NOTES[gameId]} Board and Learn results count together.`
    : gameNote(gameId);

  return (
    <div className="space-y-5">
      <BackButton onClick={onBack} />

      <div className="space-y-1.5">
        <h1 className="text-xl font-semibold tracking-tight text-[#ECECEC]">{game.name}</h1>
        <p className="text-sm leading-relaxed text-[#ECECEC]/75">{game.description}</p>
        {note && <p className="text-xs leading-relaxed text-[#ECECEC]/50">{note}</p>}
      </div>

      {boardGame && (
        <div id="games-mode">
          <SegmentedChoice<GamesMode>
            label="Mode"
            choices={[
              { id: 'board', label: 'Board' },
              { id: 'learn', label: 'Learn (rules questions)' },
            ]}
            value={mode}
            onChange={onModeChange}
          />
        </div>
      )}

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#ECECEC]/55">Tier</p>
        <TierPicker
          selectedTier={tier}
          suggestedTier={suggestedTier}
          record={record}
          onChange={onTierChange}
        />
      </div>

      <div id="games-level">
        <SegmentedChoice<string>
          label="Level"
          choices={Array.from({ length: levelCount }, (_, index) => ({
            id: String(index + 1),
            label: String(index + 1),
          }))}
          value={String(level)}
          onChange={(value) => onLevelChange(Number(value))}
        />
      </div>

      <div id="games-relaxed">
        <SwitchRow
          label="Relaxed timing"
          description="Memorise times last 1.5 times longer."
          checked={relaxed}
          onChange={onRelaxedChange}
        />
      </div>

      <p className="text-xs leading-relaxed text-[#ECECEC]/55">
        {tierRecord
          ? `Played ${tierRecord.plays} times, ${tierRecord.correct} correct.`
          : 'Not played at this tier yet.'}
      </p>

      <div id="games-play">
        <PrimaryButton
          onClick={onPlay}
          className="w-full !bg-[#E85A3C] !text-[#ECECEC] hover:!bg-[#E85A3C]/90"
        >
          Play
        </PrimaryButton>
      </div>
    </div>
  );
};

const BackButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button
    id="games-back"
    type="button"
    onClick={onClick}
    className="inline-flex min-h-[44px] items-center gap-1.5 pr-3 text-sm text-[#ECECEC]/65 hover:text-[#ECECEC]"
  >
    <ChevronLeft size={17} />
    <span>Back</span>
  </button>
);

export default GamePage;
