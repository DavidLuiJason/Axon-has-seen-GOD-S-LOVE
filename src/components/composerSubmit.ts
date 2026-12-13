/**
 * Who may submit from the shared composer, decided in one place (pure, no React).
 *
 * The composer has one `chatSendBlocked` input: true while a Chat message is being sent.
 * It blocks ONLY Chat. Web is blocked only by its own running search (`webSearchBusy`).
 * Apps never submits from the composer.
 */
import type { AxonMode } from '../types';

export interface ComposerSubmitState {
  mode: AxonMode;
  hasText: boolean;
  hasAttachments: boolean;
  /** True while a Chat message is being sent. Never blocks Web. */
  chatSendBlocked: boolean;
  /** True while a Web search is opening. Never blocks Chat. */
  webSearchBusy: boolean;
}

export type ComposerSubmitRoute = 'chat' | 'web' | 'blocked';

/** Is there something to submit in this mode? (Apps never has.) */
export function canComposerSend(state: Pick<ComposerSubmitState, 'mode' | 'hasText' | 'hasAttachments'>): boolean {
  return (
    (state.mode === 'chat' && (state.hasText || state.hasAttachments)) ||
    (state.mode === 'web' && state.hasText)
  );
}

/** Where a submit goes right now: the Chat send, the Web search, or nowhere. */
export function composerSubmitRoute(state: ComposerSubmitState): ComposerSubmitRoute {
  if (!canComposerSend(state)) return 'blocked';
  if (state.mode === 'chat') return state.chatSendBlocked ? 'blocked' : 'chat';
  if (state.mode === 'web') return state.webSearchBusy ? 'blocked' : 'web';
  return 'blocked';
}

/** The round send/search button is disabled only when there is something to send but it may not go now. */
export function isComposerSendDisabled(state: ComposerSubmitState): boolean {
  return canComposerSend(state) && composerSubmitRoute(state) === 'blocked';
}

/** The text box itself: Apps has no typing yet, Chat is locked while a message is being sent, Web is never locked by Chat. */
export function isComposerTextDisabled(state: Pick<ComposerSubmitState, 'mode' | 'chatSendBlocked'>): boolean {
  return state.mode === 'apps' || (state.mode === 'chat' && state.chatSendBlocked);
}

export interface ComposerSubmitHandlers {
  onChat: () => void;
  onWeb: () => void;
}

/** Runs the one matching handler and says which one ran. Web never calls the Chat handler. */
export function submitFromComposer(state: ComposerSubmitState, handlers: ComposerSubmitHandlers): ComposerSubmitRoute {
  const route = composerSubmitRoute(state);
  if (route === 'chat') handlers.onChat();
  else if (route === 'web') handlers.onWeb();
  return route;
}
