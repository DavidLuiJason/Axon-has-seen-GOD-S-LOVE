import React from 'react';
import type { CodeModel } from '../playTypes';

export interface CodeGuessEntry {
  guess: string;
  exact: number;
  misplaced: number;
}

interface CodeGuessProps {
  model: CodeModel;
  value: string;
  onChange: (value: string) => void;
  guesses: CodeGuessEntry[];
  error: string | null;
  onGuess: () => void;
}

export const CodeGuess: React.FC<CodeGuessProps> = ({ model, value, onChange, guesses, error, onGuess }) => (
  <div className="space-y-5">
    <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-[#ECECEC]">{model.prompt}</p>
    <div className="flex items-end gap-2">
      <label htmlFor="games-code-input" className="flex-1 space-y-2 text-xs font-semibold uppercase tracking-wider text-[#9A9B9F]">
        Four-digit guess
        <input
          id="games-code-input"
          data-testid="games-code-input"
          inputMode="numeric"
          pattern="[0-9]*"

          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete="off"
          className="w-full min-h-12 rounded-lg border border-white/15 bg-[#191A1D] px-3 py-3 text-lg font-mono font-normal normal-case tracking-[0.35em] text-[#ECECEC] outline-none focus:border-[#E85A3C]"
        />
      </label>
      <button type="button" data-testid="games-code-guess" onClick={onGuess} className="min-h-12 rounded-lg bg-[#E85A3C] px-4 py-3 text-sm font-semibold text-white">Guess</button>
    </div>
    {error && <p role="alert" className="text-sm text-[#E6A99B]">{error}</p>}
    <div data-testid="games-code-history" className="space-y-2" aria-live="polite">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#9A9B9F]">Guess history</p>
      {guesses.length === 0 ? (
        <p className="text-sm text-[#8E9094]">Your valid guesses will appear here.</p>
      ) : guesses.map((entry, index) => (
        <div key={`${entry.guess}-${index}`} className="flex items-center justify-between border-b border-white/10 py-2 text-sm">
          <span className="font-mono tracking-[0.25em] text-[#ECECEC]">{entry.guess}</span>
          <span className="text-[#B8B9BC]">{entry.exact} exact · {entry.misplaced} misplaced</span>
        </div>
      ))}
    </div>
    <p className="text-xs text-[#8E9094]">{Math.max(0, model.maxGuesses - guesses.length)} guesses remaining</p>
  </div>
);

export default CodeGuess;
