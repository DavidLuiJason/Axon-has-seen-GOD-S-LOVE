import React, { useEffect, useRef, useState } from 'react';
import { getGame, startRound, screenModel, checkAnswer, checkTappedCells, submitCodeGuess } from '../../games';
import type { Round, ScreenModel } from '../../games';
import { ToolScreenShell } from '../tools/ToolScreenShell';
import { PrimaryButton } from '../tools/ToolParts';
import type { ClassicPlayProps, PlayItem, RoundFeedback } from './playTypes';
import { TypedMemory } from './layouts/TypedMemory';
import { SelectMemory } from './layouts/SelectMemory';
import { SetSelect } from './layouts/SetSelect';
import { Choice } from './layouts/Choice';
import { Typed } from './layouts/Typed';
import { Grid } from './layouts/Grid';
import { Heaps } from './layouts/Heaps';
import { CodeGuess, type CodeGuessEntry } from './layouts/CodeGuess';
import { Imagine } from './layouts/Imagine';
import { Feedback } from './layouts/Feedback';

interface CurrentRound {
  round: Round;
  model: ScreenModel;
  number: number;
}

const makeRound = (gameId: string, tier: number, level: number, number: number): CurrentRound => {
  const round = startRound(gameId, tier, level);
  return { round, model: screenModel(round), number };
};

const expectedText = (round: Round): string => {
  if (round.kind === 'mastermind' && Array.isArray(round.code)) return round.code.join('');
  if (round.kind === 'visual' && Array.isArray(round.cells)) return round.cells.join(', ');
  if (Array.isArray(round.answer)) return round.answer.map(String).join(', ');
  return String(round.answer ?? '');
};

const explanationText = (round: Round): string => String(round.explanation ?? round.rule ?? '');

const durationFor = (model: ScreenModel, relaxed: boolean): number | null => {
  let duration: number | null = null;
  if (model.type === 'typed-memory' || model.type === 'select-memory' || model.type === 'set-select') duration = model.memorizeMs;
  if (model.type === 'grid') duration = model.showMs;
  return duration === null ? null : Math.max(1, Math.round(duration * (relaxed ? 1.5 : 1)));
};

export const ClassicPlay: React.FC<ClassicPlayProps> = ({
  gameId,
  tier,
  level,
  relaxed = false,
  onExit,
  onResult,
  onDone,
}) => {
  const game = getGame(gameId);
  const [current, setCurrent] = useState<CurrentRound>(() => makeRound(gameId, tier, level, 1));
  const [phase, setPhase] = useState<'ready' | 'memorise' | 'answer' | 'feedback' | 'done'>('ready');
  const [answer, setAnswer] = useState('');
  const [selected, setSelected] = useState<PlayItem[]>([]);
  const [tapped, setTapped] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<RoundFeedback | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [codeHistory, setCodeHistory] = useState<CodeGuessEntry[]>([]);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [imagineNote, setImagineNote] = useState('');
  const resultReported = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timedDuration = durationFor(current.model, relaxed);

  // The parent owns the only timed phase. Changing phase, replacing the round or
  // unmounting clears the timeout; there is no interval while the player answers.
  useEffect(() => {
    if (phase !== 'memorise' || timedDuration === null) return undefined;
    const timer = setTimeout(() => {
      timerRef.current = null;
      setPhase('answer');
    }, timedDuration);
    timerRef.current = timer;
    return () => {
      clearTimeout(timer);
      if (timerRef.current === timer) timerRef.current = null;
    };
  }, [phase, current.number, timedDuration]);

  const clearRoundTimer = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const showFeedback = (nextFeedback: RoundFeedback) => {
    clearRoundTimer();
    setFeedback(nextFeedback);
    setPhase('feedback');
    if (!resultReported.current) {
      resultReported.current = true;
      onResult({ gameId, tier, level, correct: nextFeedback.correct });
    }
  };

  const answerWithEngine = (value: unknown) => {
    const checked = checkAnswer(current.round, value);
    showFeedback({
      correct: checked.correct,
      expected: checked.expected,
      explanation: checked.explanation,
    });
  };

  const handleStart = () => {
    if (timedDuration !== null) setPhase('memorise');
    else setPhase('answer');
  };

  const handleNext = () => {
    clearRoundTimer();
    resultReported.current = false;
    setCurrent((previous) => makeRound(gameId, tier, level, previous.number + 1));
    setPhase('ready');
    setAnswer('');
    setSelected([]);
    setTapped([]);
    setFeedback(null);
    setCodeInput('');
    setCodeHistory([]);
    setCodeError(null);
    setImagineNote('');
  };

  const toggleSelected = (item: PlayItem) => {
    setSelected((previous) => previous.some((entry) => entry === item)
      ? previous.filter((entry) => entry !== item)
      : [...previous, item]);
  };

  const toggleCell = (index: number) => {
    setTapped((previous) => previous.includes(index)
      ? previous.filter((cell) => cell !== index)
      : [...previous, index]);
  };

  const handleGridCheck = () => {
    const correct = checkTappedCells(current.round, tapped);
    showFeedback({ correct, expected: expectedText(current.round), explanation: explanationText(current.round) });
  };

  const handleCodeGuess = () => {
    const result = submitCodeGuess(current.round, codeHistory.length, codeInput);
    if (!result.ok) {
      setCodeError('Enter exactly four digits. This guess has not been counted.');
      return;
    }
    setCodeError(null);
    const entry: CodeGuessEntry = {
      guess: result.guess.join(''),
      exact: result.exact,
      misplaced: result.misplaced,
    };
    const nextHistory = [...codeHistory, entry];
    setCodeHistory(nextHistory);
    setCodeInput('');
    if (result.finished) {
      showFeedback({
        correct: result.solved,
        expected: expectedText(current.round),
        explanation: explanationText(current.round),
      });
    }
  };

  const handleImagineDone = () => {
    clearRoundTimer();
    setPhase('done');
    onDone?.();
  };

  const showStart = phase === 'ready' && current.model.type !== 'open';
  const isMemorising = phase === 'memorise';
  const isAnswering = phase === 'answer';
  const isOpen = current.model.type === 'open';

  return (
    <ToolScreenShell
      toolName="AXON Games"
      tagline="Classic round"
      onBack={onExit}
      onLogoClick={onExit}
    >
      <div data-testid="games-round" className="space-y-5">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-3">
            <h1 data-testid="games-prompt" className="text-lg font-semibold text-[#ECECEC]">{game?.name ?? 'Game round'}</h1>
            <span className="shrink-0 text-xs text-[#8E9094]">Tier {tier} · Level {level}</span>
          </div>
          <p className="text-xs text-[#8E9094]">Round {current.number}</p>
        </div>

        {phase === 'memorise' && timedDuration !== null && (
          <div className="space-y-2" aria-live="polite">
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10" data-testid="games-memorise-bar" role="progressbar" aria-valuemin={0} aria-valuemax={timedDuration} aria-valuenow={timedDuration}>
              <div className="h-full w-full bg-[#E85A3C]" />
            </div>
            <p className="text-xs text-[#9A9B9F]">Memorise · {Math.ceil(timedDuration / 1000)} seconds</p>
          </div>
        )}

        {showStart && (
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-[#B8B9BC]">Start when you are ready.</p>
            <PrimaryButton onClick={handleStart} className="!bg-[#E85A3C] !text-white">Start round</PrimaryButton>
          </div>
        )}

        {isMemorising && current.model.type === 'typed-memory' && (
          <TypedMemory model={current.model} showMemory value={answer} onChange={setAnswer} onCheck={() => answerWithEngine(answer)} />
        )}
        {isAnswering && current.model.type === 'typed-memory' && (
          <TypedMemory model={current.model} showMemory={false} value={answer} onChange={setAnswer} onCheck={() => answerWithEngine(answer)} />
        )}
        {isMemorising && current.model.type === 'select-memory' && (
          <SelectMemory model={current.model} showMemory selected={selected} onToggle={toggleSelected} onCheck={() => answerWithEngine(selected)} />
        )}
        {isAnswering && current.model.type === 'select-memory' && (
          <SelectMemory model={current.model} showMemory={false} selected={selected} onToggle={toggleSelected} onCheck={() => answerWithEngine(selected)} />
        )}
        {isMemorising && current.model.type === 'set-select' && (
          <SetSelect model={current.model} showMemory selected={selected} onToggle={toggleSelected} onCheck={() => answerWithEngine(selected)} />
        )}
        {isAnswering && current.model.type === 'set-select' && (
          <SetSelect model={current.model} showMemory={false} selected={selected} onToggle={toggleSelected} onCheck={() => answerWithEngine(selected)} />
        )}
        {isAnswering && current.model.type === 'choice' && (
          <Choice model={current.model} onChoose={(option) => answerWithEngine(option)} />
        )}
        {isAnswering && current.model.type === 'typed' && (
          <Typed model={current.model} value={answer} onChange={setAnswer} onCheck={() => answerWithEngine(answer)} />
        )}
        {isMemorising && current.model.type === 'grid' && (
          <Grid model={current.model} showCells tapped={tapped} onToggle={toggleCell} onCheck={handleGridCheck} />
        )}
        {isAnswering && current.model.type === 'grid' && (
          <Grid model={current.model} showCells={false} tapped={tapped} onToggle={toggleCell} onCheck={handleGridCheck} />
        )}
        {isAnswering && current.model.type === 'heaps' && (
          <Heaps model={current.model} onChoose={(choice) => answerWithEngine(choice)} />
        )}
        {isAnswering && current.model.type === 'code' && (
          <CodeGuess model={current.model} value={codeInput} onChange={setCodeInput} guesses={codeHistory} error={codeError} onGuess={handleCodeGuess} />
        )}
        {current.model.type === 'open' && phase !== 'done' && (
          <Imagine model={current.model} note={imagineNote} onNoteChange={setImagineNote} onDone={handleImagineDone} />
        )}
        {phase === 'feedback' && feedback && <Feedback feedback={feedback} round={current.round} onNext={handleNext} />}
        {phase === 'done' && (
          <div className="space-y-3">
            <p className="text-base font-medium text-[#ECECEC]">Exercise complete.</p>
            <PrimaryButton onClick={onExit} className="!bg-[#E85A3C] !text-white">Exit</PrimaryButton>
          </div>
        )}

        <div className="border-t border-white/10 pt-4">
          <button type="button" data-testid="games-exit" onClick={onExit} className="min-h-11 rounded-lg border border-white/15 px-4 py-2.5 text-sm text-[#B8B9BC]">Exit game</button>
        </div>
      </div>
    </ToolScreenShell>
  );
};

export default ClassicPlay;
