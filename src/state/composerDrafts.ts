/**
 * Independent unfinished-text drafts for the three AXON places: Chat, Web and Apps.
 * Pure helpers (no React) so the separation rules can be tested directly.
 * Every function returns a new object only when something really changed.
 */
import type { AxonMode } from '../types';

export type ComposerDrafts = Readonly<Record<AxonMode, string>>;

export const EMPTY_COMPOSER_DRAFTS: ComposerDrafts = Object.freeze({ chat: '', web: '', apps: '' });

export function getDraft(drafts: ComposerDrafts, mode: AxonMode): string {
  return drafts[mode];
}

/** Replace one mode's draft. The other two drafts are never touched. */
export function setDraft(drafts: ComposerDrafts, mode: AxonMode, text: string): ComposerDrafts {
  if (drafts[mode] === text) return drafts;
  return Object.freeze({ ...drafts, [mode]: text });
}

/** Empty one mode's draft only. */
export function clearDraft(drafts: ComposerDrafts, mode: AxonMode): ComposerDrafts {
  return setDraft(drafts, mode, '');
}

/**
 * Empty one mode's draft only if it still holds what was submitted, ignoring spaces at the start and end.
 * Used after a successful Web search: if the person kept typing while the page was opening, the newer text stays.
 * Spaces are ignored because phone keyboards often leave one after a word ("Tiktok "), while the search
 * itself uses the trimmed text ("Tiktok"); comparing them exactly left the typed text in the box after sending.
 */
export function clearDraftIfEquals(drafts: ComposerDrafts, mode: AxonMode, expected: string): ComposerDrafts {
  return drafts[mode].trim() === expected.trim() ? setDraft(drafts, mode, '') : drafts;
}
