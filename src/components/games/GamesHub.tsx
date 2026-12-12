import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { hubSections, isBoardGame, listGames } from '../../games';
import type { GamesProgress } from '../../games';
import { SingleLineField } from '../tools/ToolParts';
import { ProgressLine } from './ProgressLine';
import type { GamesProgressStatus } from './useGamesProgress';

export interface GamesHubProps {
  progress: GamesProgress;
  status: GamesProgressStatus;
  search: string;
  onSearchChange: (value: string) => void;
  openSection: string | null;
  onSectionChange: (sectionId: string | null) => void;
  onSelectGame: (gameId: string) => void;
  onStartFresh: () => boolean;
}

export const GamesHub: React.FC<GamesHubProps> = ({
  progress,
  status,
  search,
  onSearchChange,
  openSection,
  onSectionChange,
  onSelectGame,
  onStartFresh,
}) => {
  const [confirmFresh, setConfirmFresh] = useState(false);
  const sections = useMemo(() => hubSections(), []);
  const query = search.trim().toLowerCase();
  const matches = useMemo(() => {
    if (!query) return [];
    return listGames().filter((game) =>
      game.name.toLowerCase().includes(query) ||
      game.description.toLowerCase().includes(query),
    );
  }, [query]);

  const startFresh = () => {
    if (onStartFresh()) setConfirmFresh(false);
  };

  return (
    <div className="space-y-5">
      <ProgressLine progress={progress} />

      {status === 'unusable' && (
        <div className="space-y-2">
          <p className="text-sm text-[#ECECEC]/65">Saved progress could not be read.</p>
          {confirmFresh ? (
            <div className="space-y-2">
              <p className="text-xs text-[#ECECEC]/55">This clears the saved progress on this device.</p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  id="games-start-fresh"
                  type="button"
                  onClick={startFresh}
                  className="min-h-[44px] rounded-lg border border-[#E85A3C]/70 px-4 py-2 text-sm text-[#ECECEC]"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmFresh(false)}
                  className="min-h-[44px] px-3 py-2 text-sm text-[#ECECEC]/60"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              id="games-start-fresh"
              type="button"
              onClick={() => setConfirmFresh(true)}
              className="min-h-[44px] rounded-lg border border-white/10 px-4 py-2 text-sm text-[#ECECEC]"
            >
              Start fresh
            </button>
          )}
        </div>
      )}

      {status === 'unavailable' && (
        <p className="text-xs leading-relaxed text-[#ECECEC]/55">
          Progress cannot be saved on this device. You can still play.
        </p>
      )}

      <SingleLineField
        id="games-search"
        value={search}
        onChange={onSearchChange}
        placeholder="Search 171 games"
      />

      {query ? (
        <div className="divide-y divide-white/10">
          {matches.length === 0 ? (
            <p className="py-4 text-sm text-[#ECECEC]/55">No game matches that.</p>
          ) : (
            matches.map((game) => {
              const record = progress.games[game.id];
              return (
                <button
                  key={game.id}
                  id={`games-game-${game.id}`}
                  type="button"
                  onClick={() => onSelectGame(game.id)}
                  className="flex min-h-[64px] w-full items-center gap-3 py-2 text-left"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-[#ECECEC]">{game.name}</span>
                    <span className="block truncate text-xs text-[#ECECEC]/55">{game.description}</span>
                  </span>
                  {isBoardGame(game.id) && (
                    <span className="shrink-0 rounded border border-white/10 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wider text-[#ECECEC]/55">
                      board
                    </span>
                  )}
                  {record && (
                    <span className="shrink-0 text-xs text-[#ECECEC]/45">Tier {record.lastTier}</span>
                  )}
                  <ChevronRight size={16} className="shrink-0 text-[#ECECEC]/40" />
                </button>
              );
            })
          )}
        </div>
      ) : (
        <div className="divide-y divide-white/10">
          {sections.map((section) => {
            const expanded = openSection === section.id;
            return (
              <section key={section.id}>
                <button
                  id={`games-section-${section.id}`}
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => onSectionChange(expanded ? null : section.id)}
                  className="flex min-h-[52px] w-full items-center gap-3 py-2 text-left"
                >
                  <span className="min-w-0 flex-1 text-sm font-medium text-[#ECECEC]">{section.title}</span>
                  <span className="text-xs text-[#ECECEC]/45">{section.games.length}</span>
                  {expanded
                    ? <ChevronDown size={17} className="text-[#ECECEC]/50" />
                    : <ChevronRight size={17} className="text-[#ECECEC]/50" />}
                </button>

                {expanded && (
                  <div className="divide-y divide-white/5 pl-2">
                    {section.games.map((game) => {
                      const record = progress.games[game.id];
                      return (
                        <button
                          key={game.id}
                          id={`games-game-${game.id}`}
                          type="button"
                          onClick={() => onSelectGame(game.id)}
                          className="flex min-h-[62px] w-full items-center gap-3 py-2 text-left"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium text-[#ECECEC]">{game.name}</span>
                            <span className="block truncate text-xs text-[#ECECEC]/55">{game.description}</span>
                          </span>
                          {isBoardGame(game.id) && (
                            <span className="shrink-0 rounded border border-white/10 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wider text-[#ECECEC]/55">
                              board
                            </span>
                          )}
                          {record && (
                            <span className="shrink-0 text-xs text-[#ECECEC]/45">Tier {record.lastTier}</span>
                          )}
                          <ChevronRight size={16} className="shrink-0 text-[#ECECEC]/40" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default GamesHub;
