# BUILD REPORT: AXON Web search submission and mode separation

Director: Claude (AXON Web). Base: the repository archive supplied with this task (`Axon-has-seen-GOD-S-LOVE-main.zip`, 5,462 files). The archive named in the brief (`AXON-WEB-OWNER-PANEL-MERGED-WITH-GAMES-S1-S2-S3.zip`) was not supplied; the supplied repo already contains the code the brief describes (same `disabled={isSending || mode !== 'chat'}` line, same `composerInput` state), so it was used as the base.

## Root causes (confirmed in source, then reproduced in a browser)

**A. The Web search button did nothing.** `App.tsx` passed `disabled={isSending || mode !== 'chat'}`, which is always true in Web. `Composer.handleSubmit` starts with `if (!canSend || disabled) return;`, which runs before the Web branch. The button therefore returned immediately. Reproduced on the ORIGINAL code in headless Chromium: the Web button produced zero search calls.
*Finding that refines the brief:* the Enter key already worked in the original, because its handler called `handleWebSearch()` directly and skipped the guard. The failure was the button. The fix still sends Enter through the same guarded path, so the two cannot disagree again.

**B. One draft shared by all modes.** `App.tsx` had a single `composerInput` state passed to the Composer in every mode. Reproduced on the original: Chat text appeared in Web and Apps.

**C. Further defects found on the Web path (not in the brief, same lifecycle):**
1. `handleWebSearch` had no `catch`. A thrown or rejected search gave no message.
2. The "already searching" check was React state, so two quick taps could both start a search.
3. `EmbeddedWebUiService` started native sync jobs without waiting (`void this.syncNative()`) and several could run together. Two jobs that each saw "no native page yet" each created one: a duplicate native page, and tabs mapped to the wrong page.
4. A native `embedState` event arriving before the `newTab` reply was treated as a website pop-up and added a stray blank screen tab.
5. `search()` on an existing tab sent `navigate`, which the native side applies to its OWN open page, without first making that page the tab's page.
6. A native call that never answered would freeze the search (button stuck busy).

Defects 3 to 6 were proven with a mocked native browser: tests 2, 3, 4 and 7 in `tests/browserEmbeddedFirstSearch.test.ts` FAIL on the original service and pass now. The other seven tests in that file pass on both versions and guard existing behaviour.

## Fixes

| Area | Change |
|---|---|
| `src/App.tsx` | `disabled={isSending}` (Chat sending only, never mode-based). One typed `ComposerDrafts` state (chat, web, apps); Composer is given `drafts[mode]`; typing writes that mode only. New Chat clears the Chat draft only. Passes `clearDraft` so a successful Web search clears only the Web draft. |
| `src/state/composerDrafts.ts` (new) | Pure helpers: `setDraft`, `clearDraft`, `clearDraftIfEquals`. |
| `src/components/composerSubmit.ts` (new) | One place that decides who may submit: Chat blocked only by a Chat send; Web blocked only by its own running search; Apps never submits. |
| `src/web/ui/webSearchSubmit.ts` (new) | `runWebSearch` (trim, ensure a normal tab, search, never throws) and `WebSearchSubmitter` (synchronous one-at-a-time guard, busy state always ends, success and error hooks). |
| `src/components/Composer.tsx` | Button and Enter both go through `submitFromComposer`. Web uses `WebSearchSubmitter`. Errors show in the existing notice and the query stays. The draft clears only after success, and only if the text is unchanged. |
| `src/web/ui/embeddedWebService.ts` | One ordered queue for every job that creates, maps, closes or switches native pages. Native state events received mid-creation are held and replayed after the mapping is set. Search re-reads the open tab when it runs and switches the native page to it before navigating. Native calls have a 15 s limit (`commandTimeoutMs`) and report "The browser did not answer in time." Syncs queued but not started are merged. While a switch or search is in progress, native events do not pull the screen back to the old tab. |

Not changed: any Java file, `BrowserActivity`, `EmbeddedWeb.java`, `BrowserPlugin.java`, the plugin interface, the AXON autonomous agent, Games, Code, Brain, `package.json`, shared notes files.

## Architecture check of the path

Web composer, then `handleSubmit`, then `handleWebSearch`, then `getWebUiService()`, then `EmbeddedWebUiService`, then `AxonBrowser.embed`, then `EmbeddedWeb.run`, then Android WebView. On a phone `installAndroidWebUi.ts` registers the embedded service; in a browser the in-memory preview is used. The Java side was read and needs no change for this repair (`newTab` replies at once and sends its state event about 80 ms later, which is why the stray-tab race is a timing risk rather than a constant failure). It could not be compiled or run here: see `ANDROID_VERIFICATION.md`.

## Behaviour notes for the owner
* A failed search keeps the text and shows the message in the existing bottom notice.
* If you keep typing while a page is opening, a successful search does not erase your newer text.
* A Chat message being sent no longer affects Web at all, and a Web search never affects Chat.
* Attachments and "Web grounding" are Chat features held inside the Composer; they were not changed.
