import {
  BOARD_GAME_IDS,
  BOARD_NOTES,
  boardModeOf,
  checkPuzzleMove,
  checkRecall,
  humanToMove,
  isBoardGame,
  matchLegalMoves,
  matchOutcome,
  matchView,
  moveWords,
  startBoardRound,
} from '../src/games';
import type { BoardView } from '../src/games';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertView(view: BoardView, gameId: string, tier: number, level: number): void {
  assert(Number.isInteger(view.cols) && view.cols > 0, `${gameId} ${tier}/${level}: cols`);
  assert(Number.isInteger(view.rows) && view.rows > 0, `${gameId} ${tier}/${level}: rows`);
  assert(Array.isArray(view.squares), `${gameId} ${tier}/${level}: squares array`);
  assert(view.squares.length === view.cols * view.rows, `${gameId} ${tier}/${level}: square count`);
  assert(view.squares.every((square) => typeof square.sq === 'string' && (square.piece === null || typeof square.piece === 'string') && typeof square.dark === 'boolean'), `${gameId} ${tier}/${level}: square fields`);
  assert(typeof view.legend === 'object' && view.legend !== null, `${gameId} ${tier}/${level}: legend`);
  assert((view.turn === null || view.turn === 0 || view.turn === 1) && (view.checkSquare === null || typeof view.checkSquare === 'string'), `${gameId} ${tier}/${level}: turn and check square`);
  assert(Array.isArray(view.lastMove) && Array.isArray(view.captured) && view.captured.length === 2, `${gameId} ${tier}/${level}: highlights and captures`);
  assert(typeof view.statusText === 'string', `${gameId} ${tier}/${level}: status text`);
}

let rounds = 0;
for (const gameId of BOARD_GAME_IDS) {
  assert(isBoardGame(gameId), `${gameId}: public board id`);
  assert(typeof BOARD_NOTES[gameId] === 'string' && BOARD_NOTES[gameId]!.trim().length > 0, `${gameId}: honest board note`);
  const mode = boardModeOf(gameId);
  assert(['match', 'puzzle', 'recall', 'blindfold'].includes(mode), `${gameId}: mode`);
  for (const tier of [1, 8, 15]) {
    for (const level of [1, 2, 3]) {
      const round = startBoardRound(gameId, tier, level, 5);
      rounds += 1;
      const expectedKind = mode === 'match' ? 'board-match' : mode === 'puzzle' ? 'board-puzzle' : mode === 'blindfold' ? 'board-blindfold' : 'board-recall';
      assert(round.kind === expectedKind, `${gameId}: expected ${expectedKind}, received ${round.kind}`);
      if (round.kind === 'board-match') {
        assert(round.gameId === gameId, `${gameId}: match id`);
        assert(typeof round.rule === 'string' && Array.isArray(round.steps), `${gameId}: match rule and steps`);
        assert(round.humanSide === (level === 2 ? 1 : 0), `${gameId}: match human side`);
        const view = matchView(round);
        assertView(view, gameId, tier, level);
        assert(Array.isArray(matchLegalMoves(round)), `${gameId}: legal moves`);
        assert(typeof humanToMove(round) === 'boolean', `${gameId}: player turn`);
        const outcome = matchOutcome(round);
        assert(!outcome.finished && !outcome.correct && typeof outcome.summary === 'string', `${gameId}: initial outcome`);
      } else if (round.kind === 'board-puzzle') {
        assert(round.gameId === gameId, `${gameId}: puzzle id`);
        assert(typeof round.prompt === 'string' && Array.isArray(round.legal), `${gameId}: puzzle prompt and legal moves`);
        assert(typeof round.rule === 'string' && Array.isArray(round.steps), `${gameId}: puzzle rule and steps`);
        assertView(round.view, gameId, tier, level);
        assert(round.legal.length > 0, `${gameId}: puzzle has legal moves`);
        assert(typeof moveWords(round.legal[0]!) === 'string', `${gameId}: move words`);
        const checked = checkPuzzleMove(round, round.legal[0]!);
        assert(typeof checked.correct === 'boolean' && typeof checked.legal === 'boolean', `${gameId}: puzzle result flags`);
        assert(typeof checked.expected === 'string' && typeof checked.explanation === 'string', `${gameId}: puzzle feedback fields`);
      } else {
        assert(round.gameId === gameId, `${gameId}: recall id`);
        assert(typeof round.memorizeMs === 'number' && Array.isArray(round.moveLines), `${gameId}: recall timing and move lines`);
        assert(typeof round.question === 'string' && Array.isArray(round.choices) && round.choices.length > 0, `${gameId}: recall question and choices`);
        assert(typeof round.rule === 'string' && Array.isArray(round.steps), `${gameId}: recall rule and steps`);
        if (round.view) assertView(round.view, gameId, tier, level);
        if (round.kind === 'board-blindfold') assert(round.view === null && round.moveLines.length > 0, `${gameId}: blindfold has moves and no board`);
        const checked = checkRecall(round, round.choices[0]!);
        assert(typeof checked.correct === 'boolean' && typeof checked.expected === 'string' && typeof checked.explanation === 'string', `${gameId}: recall feedback fields`);
      }
    }
  }
}

assert(rounds === BOARD_GAME_IDS.length * 3 * 3, `expected 99 rounds, got ${rounds}`);
console.log(`Board contract passed: ${rounds} generated rounds across ${BOARD_GAME_IDS.length} games, tiers 1/8/15, levels 1/2/3.`);
