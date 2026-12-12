import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { ClassicPlay } from '../games/ClassicPlay';
import { BoardPlay } from '../games/BoardPlay';
import type { PlayViewProps } from '../games/BoardPlay';
import { getGame, isBoardGame, levelsInTier, recommendedTier } from '../../games';
import { ToolScreenShell } from '../tools/ToolScreenShell';
import { GamesHub } from '../games/GamesHub';
import { GamePage, type GamesMode } from '../games/GamePage';
import { useGamesProgress } from '../games/useGamesProgress';

export const toolScreen = { toolId: 'axon-games' };

type GamesView = 'hub' | 'game' | 'play';

/** Bridges the S1 play contract to S2's existing catalogue-derived title props. */
const ClassicPlayAdapter: React.FC<PlayViewProps> = ({
  gameId, tier, level, relaxed, onResult, onExit,
}) => (
  <ClassicPlay
    gameId={gameId}
    tier={tier}
    level={level}
    relaxed={relaxed}
    onResult={onResult}
    onExit={onExit}
  />
);

interface GameSelection {
  gameId: string;
  tier: number;
  level: number;
  relaxed: boolean;
  mode: GamesMode;
}

export const GamesScreen: React.FC<{ onBack: () => void; onLogoClick: () => void }> = ({ onBack, onLogoClick }) => {
  const { progress, status, record, reset } = useGamesProgress();
  const [view, setView] = useState<GamesView>('hub');
  const [selection, setSelection] = useState<GameSelection | null>(null);
  const [search, setSearch] = useState('');
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [saveError, setSaveError] = useState(false);
  const saveErrorShownRef = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const hubScrollTopRef = useRef(0);

  const rememberHubScroll = useCallback(() => {
    const main = rootRef.current?.querySelector<HTMLElement>('main');
    if (main) hubScrollTopRef.current = main.scrollTop;
  }, []);

  useLayoutEffect(() => {
    if (view !== 'hub') return;
    const main = rootRef.current?.querySelector<HTMLElement>('main');
    if (main) main.scrollTop = hubScrollTopRef.current;
  }, [view]);

  const openGame = useCallback((gameId: string) => {
    rememberHubScroll();
    const previous = progress.games[gameId];
    const tier = previous?.lastTier ?? recommendedTier(progress, gameId);
    setSelection({
      gameId,
      tier,
      level: 1,
      relaxed: false,
      mode: 'board',
    });
    setView('game');
  }, [progress, rememberHubScroll]);

  const goBackOneLevel = useCallback(() => {
    if (view === 'play') {
      setView('game');
    } else if (view === 'game') {
      setView('hub');
    } else {
      onBack();
    }
  }, [view, onBack]);

  const handleTierChange = useCallback((tier: number) => {
    setSelection((current) => {
      if (!current) return current;
      const maxLevel = levelsInTier(current.gameId, tier);
      return {
        ...current,
        tier,
        level: current.level > maxLevel ? 1 : current.level,
      };
    });
  }, []);

  const handleResult = useCallback((result: { correct: boolean }) => {
    if (!selection) return;
    const saved = record({
      gameId: selection.gameId,
      tier: selection.tier,
      level: selection.level,
      correct: result.correct,
    });
    if (saved === false && !saveErrorShownRef.current) {
      saveErrorShownRef.current = true;
      setSaveError(true);
    }
  }, [record, selection]);

  const startPlay = useCallback(() => {
    saveErrorShownRef.current = false;
    setSaveError(false);
    setView('play');
  }, []);

  const handleStartFresh = useCallback(() => reset(), [reset]);

  if (view === 'play' && selection) {
    const game = getGame(selection.gameId);
    const playKey = `${selection.gameId}-${selection.tier}-${selection.level}-${selection.mode}`;
    const playProps: PlayViewProps = {
      gameId: selection.gameId,
      gameName: game?.name ?? selection.gameId,
      tier: selection.tier,
      level: selection.level,
      relaxed: selection.relaxed,
      onResult: handleResult,
      onExit: goBackOneLevel,
    };

    return (
      <div id="games-screen" ref={rootRef} className="flex h-full min-h-0 w-full flex-col bg-[#121315] text-[#ECECEC]">
        <div className="flex shrink-0 flex-wrap items-center gap-3 px-5 py-2">
          <button
            id="games-back"
            type="button"
            onClick={goBackOneLevel}
            className="inline-flex min-h-[44px] items-center gap-1.5 pr-3 text-sm text-[#ECECEC]/65 hover:text-[#ECECEC]"
          >
            <ChevronLeft size={17} />
            <span>Back</span>
          </button>
          {saveError && (
            <p id="games-save-error" className="text-xs text-[#ECECEC]/55">
              This result could not be saved.
            </p>
          )}
        </div>
        <div className="min-h-0 flex-1">
          {isBoardGame(selection.gameId) && selection.mode === 'board' ? (
            <BoardPlay key={playKey} {...playProps} />
          ) : (
            <ClassicPlayAdapter key={playKey} {...playProps} />
          )}
        </div>
      </div>
    );
  }

  return (
    <div id="games-screen" ref={rootRef} className="h-full min-h-0 w-full">
      <ToolScreenShell
        toolName="AXON Games"
        tagline="PRACTISE YOUR MIND"
        onBack={goBackOneLevel}
        onLogoClick={onLogoClick}
      >
        {view === 'hub' ? (
          <GamesHub
            progress={progress}
            status={status}
            search={search}
            onSearchChange={setSearch}
            openSection={openSection}
            onSectionChange={setOpenSection}
            onSelectGame={openGame}
            onStartFresh={handleStartFresh}
          />
        ) : selection ? (
          <GamePage
            gameId={selection.gameId}
            progress={progress}
            tier={selection.tier}
            level={selection.level}
            relaxed={selection.relaxed}
            mode={selection.mode}
            onBack={goBackOneLevel}
            onTierChange={handleTierChange}
            onLevelChange={(level) => setSelection((current) => current ? { ...current, level } : current)}
            onRelaxedChange={(relaxed) => setSelection((current) => current ? { ...current, relaxed } : current)}
            onModeChange={(mode) => setSelection((current) => current ? { ...current, mode } : current)}
            onPlay={startPlay}
          />
        ) : null}
      </ToolScreenShell>
    </div>
  );
};

export default GamesScreen;
