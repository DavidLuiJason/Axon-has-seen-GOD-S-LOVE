import { useCallback, useRef, useState } from 'react';
import {
  browserProgressStorage,
  emptyProgress,
  readProgress,
  recordResult,
  resetProgress,
  writeProgress,
} from '../../games';
import type {
  GamesProgress,
  GamesProgressStorage,
  ProgressRead,
} from '../../games';

export type GamesProgressStatus = 'ready' | 'unusable' | 'unavailable';

export interface GamesResultInput {
  gameId: string;
  tier: number;
  level: number;
  correct: boolean;
}

interface InitialProgress {
  storage: GamesProgressStorage | null;
  progress: GamesProgress;
  status: GamesProgressStatus;
}

function readInitialProgress(): InitialProgress {
  const storage = browserProgressStorage();

  if (!storage) {
    return {
      storage: null,
      progress: emptyProgress(),
      status: 'unavailable',
    };
  }

  const result: ProgressRead = readProgress(storage);

  if (result.kind === 'unusable') {
    return {
      storage,
      progress: emptyProgress(),
      status: 'unusable',
    };
  }

  return {
    storage,
    progress: result.kind === 'ok' ? result.progress : emptyProgress(),
    status: 'ready',
  };
}

/**
 * Owns the one read and all later progress writes for the Games screens.
 * The initializer only reads. A damaged save is never overwritten until the
 * player explicitly chooses Start fresh.
 */
export function useGamesProgress(): {
  progress: GamesProgress;
  status: GamesProgressStatus;
  record: (result: GamesResultInput) => boolean | null;
  reset: () => boolean;
  canSave: boolean;
} {
  const [initial] = useState<InitialProgress>(readInitialProgress);
  const storageRef = useRef<GamesProgressStorage | null>(initial.storage);
  const [progress, setProgress] = useState<GamesProgress>(initial.progress);
  const [status, setStatus] = useState<GamesProgressStatus>(initial.status);

  const record = useCallback((result: GamesResultInput): boolean | null => {
    const next = recordResult(progress, result);
    setProgress(next);

    const storage = storageRef.current;
    // No write follows an unusable read. The player must reset first.
    if (!storage || status !== 'ready') return null;

    const saved = writeProgress(storage, next, new Date().toISOString());
    return saved.ok;
  }, [progress, status]);

  const reset = useCallback((): boolean => {
    const storage = storageRef.current;
    if (!storage || !resetProgress(storage)) return false;

    setProgress(emptyProgress());
    setStatus('ready');
    return true;
  }, []);

  return {
    progress,
    status,
    record,
    reset,
    canSave: storageRef.current !== null && status !== 'unusable',
  };
}

export default useGamesProgress;
