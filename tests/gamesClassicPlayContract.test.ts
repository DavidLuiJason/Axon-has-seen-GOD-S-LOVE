import { describe, expect, it } from './support/miniTest.ts';
import {
  createSeededRandom,
  listGames,
  levelsInTier,
  resetRandomSource,
  screenModel,
  setRandomSource,
  startRound,
} from '../src/games';

const ALLOWED_LAYOUTS = new Set([
  'typed-memory',
  'select-memory',
  'set-select',
  'choice',
  'typed',
  'grid',
  'heaps',
  'code',
  'open',
]);

describe('ClassicPlay screen model contract', () => {
  it('maps every listed game at tiers 1, 8 and 15 to one of the nine supported layouts', () => {
    setRandomSource(createSeededRandom(20261114));
    try {
      const games = listGames();
      expect(games.length).toBeGreaterThan(0);

      for (const game of games) {
        for (const tier of [1, 8, 15]) {
          const levels = levelsInTier(game.id, tier);
          expect(levels).toBeGreaterThan(0);
          const level = 1;
          const round = startRound(game.id, tier, level);
          const model = screenModel(round);
          expect(ALLOWED_LAYOUTS.has(model.type), `${game.id} at tier ${tier} returned ${model.type}`).toBe(true);
        }
      }
    } finally {
      resetRandomSource();
    }
  });
});
