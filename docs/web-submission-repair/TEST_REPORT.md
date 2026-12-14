# TEST REPORT

Environment: Linux sandbox, Node 22, global `tsx` and `tsc` (6.0.3). **No network, so `npm install` was impossible**: no `node_modules` in the archive, no `vite`, no React typings, no Android SDK. To run tests I used throwaway stubs kept OUTSIDE the ZIP: a stub `@capacitor/core` and links to a global `react`. Mocked or stubbed parts are named below.

## New tests (all pass)
| Command | Result |
|---|---|
| `tsx tests/composerSubmit.test.ts` | 13 / 13 |
| `tsx tests/composerDrafts.test.ts` | 10 / 10 |
| `tsx tests/browserEmbeddedFirstSearch.test.ts` | 11 / 11 |

Coverage against the brief: Composer submission items 1 to 10 are tests 1 to 10 in `composerSubmit`. Mode separation items 1 to 7 are tests 1 to 7 in `composerDrafts`. Native Web integration items 1 to 6 are in `browserEmbeddedFirstSearch`. These test the pure logic Composer calls and a MOCKED native browser (`FakeNativeBrowser`, modelled on `EmbeddedWeb.java`). They do not render React and do not touch a phone.

**Fails-before proof.** On the original code, `browserEmbeddedFirstSearch` tests 2, 3, 4 and 7 fail (wrong-page navigate, stray blank tab, duplicate native page, frozen search). The other tests are regression guards that pass on both.

## Rendered-app check (extra, sandbox only, NOT in the ZIP)
The real `App.tsx` and `Composer.tsx` were bundled with esbuild (stubs for `lucide-react`, Capacitor, the brain boundary, Vite's `import.meta.glob`) and driven in headless Chromium with a controllable Web service: 38 checks covering the search button, Enter, search while Chat is sending, double submit, error display for returned/thrown/rejected failures, retry, and all draft rules.
* FIXED code: **38 / 38 pass.**
* ORIGINAL code: 22 / 38 (button does not search, Chat text leaks into Web and Apps, no error shown). Enter passed on the original, as noted in `BUILD_REPORT.md`.
This used a mock Web service in a desktop browser. It is not an Android test.

## Existing Web regression (all pass, run on the modified tree)
`browserEmbeddedService` 10, `browserWebUiMock` 10, `webUi` 51 checks, `quickAction` 26 checks, `webOwnerPanelText` 5, `browserTabGroups` 5, `browserIncognitoStealth` 13, `browserSavedBrowsing` 25, `browserLongTail` 14, `browserParityMatrix` 8, `browserDeviceProfile` 7, `browserAxonAgent` 20, `browserSessionBoundary` 6, `browserStepGuard` 48 checks, `browserCommandGateway` 25 checks, `gamesScreenModel` pass, `nativeWebUiService.test.mjs` 44, `nativeWebUiBridge.test.mjs` 10 (run with my stub moved aside; it writes its own), `browserRuntime150.test.mjs` 163, `browserPageTools.test.mjs` 4, `browserAxonPageAgent.test.mjs` 8, `browserSiteSimulation.test.mjs` 50, `browserOverlayApply.test.py` OK.

## Full suite sweep: PARTIAL
`node tools/run-tests.mjs` was started on both the original and the modified tree and stopped after about 208 of 393 files (the `live*` tests take 30 to 48 s each here). On the 208 files both runs completed, results were identical. Two files fail on BOTH trees and are unrelated to this work: `capabilityTruth.test.ts` and `engineTruth.test.ts` (`DIRECTOR_NAP.txt` note N21 already records the engineTruth failure). The remaining files (alphabetically after `liveBrainRandomPicker`) are **NOT RUN**.

## Type check
* `tsc --strict` (6.0.3) over `composerDrafts.ts`, `composerSubmit.ts`, `webSearchSubmit.ts`, `embeddedWebService.ts` and the three new tests: **clean**.
* `Composer.tsx` and `App.tsx`: **NOT FULLY CHECKED**. React typings are not installed, so the checker reports only missing-package noise. The repo's own `npm run lint` (TypeScript 7) is **NOT RUN**. The cloud build is the first full check.

## NOT RUN
| Step | Reason |
|---|---|
| `npm run build` (Vite production build) | `vite` and dependencies not installed, no network. The esbuild bundle above proves the app compiles and runs, but it is not the production build. |
| `npm run lint` / full repo `tsc` | dependencies and typings missing. |
| Remaining ~185 test files of the full sweep | time. |
| Android build, device test | no Android SDK or device: see `ANDROID_VERIFICATION.md`. |


## ROUND 2 additions
New tests (all pass): `webViewportRect.test.ts` 6/6, `webTabCardSize.test.ts` 2/2, `composerDrafts.test.ts` now 11 (adds the trailing-space case), `composerSubmit.test.ts` now 14 (adds it too). Re-run on the final code: `browserEmbeddedFirstSearch` 11/11, `browserEmbeddedService` 10/10, `webUi` 51, `quickAction` 26, all browser* suites listed above, `nativeWebUiService` 44, `browserRuntime150` 163, `browserAxonPageAgent` 8. `tsc --strict` on the new and changed pure files: clean.
Rendered-app checks (desktop Chromium, sandbox only): 38/38 with the earlier mock Web service, and 10/10 with a phone-like fake native layer driving the real `EmbeddedWebUiService` (page rectangle between the bars, dark background cut away only there, touch guard reports the page touchable, one native page, text with a trailing space cleared). The equal-size tab cards are covered by a source check only; card heights were not measured in a browser (Tailwind is not installed here). Still NOT RUN: Vite build, repo lint, full 393-file sweep, Android build, phone test.
