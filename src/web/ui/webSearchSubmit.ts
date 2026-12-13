/**
 * Submitting a Web search from the composer (pure, no React).
 *
 * Path: composer -> WebSearchSubmitter.submit -> runWebSearch -> getWebUiService() -> the Web engine.
 * Rules: one search at a time (checked synchronously, so a fast double tap cannot start two);
 * every failure, including a thrown error or a rejected promise, comes back as a readable message;
 * the busy state always ends, after success or failure.
 */
import type { WebUiService } from './webUiTypes.ts';

export type WebSearchService = Pick<WebUiService, 'getState' | 'newTab' | 'search'>;
export type WebSearchOutcome = Readonly<{ ok: true }> | Readonly<{ ok: false; message: string }>;

const fail = (message: string): WebSearchOutcome => Object.freeze({ ok: false as const, message });

function describeError(error: unknown): string {
  const detail = error instanceof Error ? error.message.trim() : typeof error === 'string' ? error.trim() : '';
  return detail ? `The search could not be opened: ${detail}` : 'The search could not be opened. Please try again.';
}

/** Trim the query, make sure a normal tab is open, then open the search in it. Never throws. */
export async function runWebSearch(service: WebSearchService, rawQuery: string): Promise<WebSearchOutcome> {
  const query = rawQuery.trim();
  if (!query) return fail('Type something to search or a web address.');
  try {
    if (!service.getState().activeTabId) {
      const created = await service.newTab('normal');
      if (!created.ok) return fail(created.message);
    }
    const result = await service.search(query);
    return result.ok ? Object.freeze({ ok: true as const }) : fail(result.message);
  } catch (error) {
    return fail(describeError(error));
  }
}

export interface WebSearchHooks {
  /** true when a search starts, false when it ends (success or failure). */
  onBusyChange?: (busy: boolean) => void;
  /** The page opened. `query` is the trimmed text that was searched. */
  onSuccess?: (query: string) => void;
  /** The search failed. The text stays in the box; show this message. */
  onError?: (message: string) => void;
}

export type WebSearchSubmitResult =
  | Readonly<{ status: 'success'; query: string }>
  | Readonly<{ status: 'error'; message: string }>
  | Readonly<{ status: 'ignored'; reason: 'busy' | 'empty' }>;

function safely(call: () => void): void {
  try { call(); } catch { /* a screen callback must never break the search state */ }
}

export class WebSearchSubmitter {
  private busy = false;

  get isBusy(): boolean { return this.busy; }

  async submit(rawQuery: string, service: WebSearchService, hooks: WebSearchHooks = {}): Promise<WebSearchSubmitResult> {
    if (this.busy) return { status: 'ignored', reason: 'busy' };
    const query = rawQuery.trim();
    if (!query) return { status: 'ignored', reason: 'empty' };

    this.busy = true; // set before any await: a second tap in the same moment is refused
    safely(() => hooks.onBusyChange?.(true));
    let outcome: WebSearchOutcome;
    try {
      outcome = await runWebSearch(service, query);
    } catch (error) {
      outcome = fail(describeError(error));
    }
    this.busy = false;
    safely(() => hooks.onBusyChange?.(false)); // the button is usable again before the result is reported

    if (outcome.ok) {
      safely(() => hooks.onSuccess?.(query));
      return { status: 'success', query };
    }
    const message = outcome.message;
    safely(() => hooks.onError?.(message));
    return { status: 'error', message };
  }
}
