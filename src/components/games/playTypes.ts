import type { ScreenModel } from '../../games';

export type PlayItem = string | number;
export type RoundPhase = 'ready' | 'memorise' | 'answer' | 'feedback' | 'done';

export interface RoundResult {
  gameId: string;
  tier: number;
  level: number;
  correct: boolean;
}

export interface RoundFeedback {
  correct: boolean;
  expected: string;
  explanation: string;
}

export interface ClassicPlayProps {
  gameId: string;
  tier: number;
  level: number;
  relaxed?: boolean;
  onExit: () => void;
  onResult: (result: RoundResult) => void;
  onDone?: () => void;
}

export type TypedMemoryModel = Extract<ScreenModel, { type: 'typed-memory' }>;
export type SelectMemoryModel = Extract<ScreenModel, { type: 'select-memory' }>;
export type SetSelectModel = Extract<ScreenModel, { type: 'set-select' }>;
export type ChoiceModel = Extract<ScreenModel, { type: 'choice' }>;
export type TypedModel = Extract<ScreenModel, { type: 'typed' }>;
export type GridModel = Extract<ScreenModel, { type: 'grid' }>;
export type HeapsModel = Extract<ScreenModel, { type: 'heaps' }>;
export type CodeModel = Extract<ScreenModel, { type: 'code' }>;
export type ImagineModel = Extract<ScreenModel, { type: 'open' }>;
