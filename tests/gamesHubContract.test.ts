import { describe, expect, it } from './support/miniTest.ts';
import {
  BOARD_GAME_IDS,
  BOARD_NOTES,
  getGame,
  hubSections,
  levelsInTier,
  recommendedTier,
  emptyProgress,
} from '../src/games';

describe('AXON Games hub contract', () => {
  it('lists every game exactly once and supports every tier', () => {
    const ids = hubSections().flatMap((section) => section.games.map((game) => game.id));

    expect(ids).toHaveLength(171);
    expect(new Set(ids).size).toBe(171);

    for (const id of ids) {
      expect(getGame(id), `${id} must exist in the catalogue`).toBeDefined();

      for (let tier = 1; tier <= 15; tier += 1) {
        expect(levelsInTier(id, tier), `${id} tier ${tier} must have a level`).toBeGreaterThanOrEqual(1);
      }

      expect(recommendedTier(emptyProgress(), id), `${id} starts with tier 1 suggested`).toBe(1);
    }
  });

  it('gives every board game an honest note', () => {
    for (const id of BOARD_GAME_IDS) {
      expect(typeof BOARD_NOTES[id]).toBe('string');
      expect(BOARD_NOTES[id].trim().length).toBeGreaterThan(0);
    }
  });
});
