# FILE CHANGE MANIFEST

Compared with the supplied archive. Paths are repo-root relative. The ZIP has no wrapper folder.

## Modified (3)
* `src/App.tsx`: per-mode drafts, Chat-only `disabled`, `clearDraft` prop, new-chat clears the Chat draft only.
* `src/components/Composer.tsx`: shared guarded submit path for button and Enter, Web search through `WebSearchSubmitter`, `clearDraft` prop, error notice.
* `src/web/ui/embeddedWebService.ts`: ordered native job queue, held state events during page creation, correct-page navigate, native call time limit.

## Added: source (3)
* `src/state/composerDrafts.ts`
* `src/components/composerSubmit.ts`
* `src/web/ui/webSearchSubmit.ts`

## Added: tests (3)
* `tests/composerSubmit.test.ts` (13 tests)
* `tests/composerDrafts.test.ts` (10 tests)
* `tests/browserEmbeddedFirstSearch.test.ts` (11 tests)

## Added: documents (5)
* `docs/web-submission-repair/BUILD_REPORT.md`
* `docs/web-submission-repair/TEST_REPORT.md`
* `docs/web-submission-repair/FILE_CHANGE_MANIFEST.md`
* `docs/web-submission-repair/ANDROID_VERIFICATION.md`
* `docs/web-submission-repair/BRAIN_INTEGRATION_STATUS.md`

## Deleted: none.

## Deliberately not touched
`package.json` (the new tests run with `npm run test:all`, which picks up every `tests/*.test.ts`; they are not added to the hand-written `test:kernel` line), `DIRECTOR_NAP.txt`, `NOW.txt`, `MERGE_TAG.txt`, all Java and overlay files, Games, Code, Brain, the autonomous agent files.
