# FILE CHANGE MANIFEST

Compared with the supplied archive. Paths are repo-root relative. The ZIP has no wrapper folder.

## Modified (7) - cumulative against the original archive (round 1 + round 2)
* `src/App.tsx`: per-mode drafts, Chat-only `disabled`, `clearDraft` prop, new-chat clears the Chat draft only.
* `src/components/Composer.tsx`: shared guarded submit path for button and Enter, Web search through `WebSearchSubmitter`, `clearDraft` prop, error notice.
* `src/web/ui/embeddedWebService.ts`: ordered native job queue, held state events during page creation, correct-page navigate, native call time limit.
* `src/components/TopBar.tsx` (round 2): one attribute (`data-axon-chrome="top"`) so the page area can stop below the top bar.
* `src/components/web/AxonWebScreen.tsx` (round 2): page area = free band between top bar and composer; cuts the dark background away in that band; no longer re-measures on every progress update.
* `src/components/web/WebTabCard.tsx` (round 2): every tab card has the same picture frame and fills its cell (equal size).
* `src/index.css` (round 2): rule that cuts the dark app background away only where the native page shows.

## Added: source (4)
* `src/state/composerDrafts.ts`
* `src/components/composerSubmit.ts`
* `src/web/ui/webSearchSubmit.ts`
* `src/components/web/webViewportRect.ts` (round 2)

## Added: tests (5)
* `tests/composerSubmit.test.ts` (14 tests)
* `tests/composerDrafts.test.ts` (11 tests)
* `tests/browserEmbeddedFirstSearch.test.ts` (11 tests)
* `tests/webViewportRect.test.ts` (6 tests, round 2)
* `tests/webTabCardSize.test.ts` (2 tests, round 2)

## Added: documents (6)
* `docs/web-submission-repair/ROUND_2_REPORT.md` (round 2)
* `docs/web-submission-repair/BUILD_REPORT.md`
* `docs/web-submission-repair/TEST_REPORT.md`
* `docs/web-submission-repair/FILE_CHANGE_MANIFEST.md`
* `docs/web-submission-repair/ANDROID_VERIFICATION.md`
* `docs/web-submission-repair/BRAIN_INTEGRATION_STATUS.md`

## Deleted: none.

## Deliberately not touched
`package.json` (the new tests run with `npm run test:all`, which picks up every `tests/*.test.ts`; they are not added to the hand-written `test:kernel` line), `DIRECTOR_NAP.txt`, `NOW.txt`, `MERGE_TAG.txt`, all Java and overlay files, Games, Code, Brain, the autonomous agent files.
