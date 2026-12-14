# ROUND 2: what the phone test showed, and the fixes

Evidence: two phone screenshots (Web mode, text "Tiktok" still in the box; tab switcher with two Google tabs and a shorter "New tab" card).

## What was really going on
The search itself now worked: the tab switcher shows Google loaded. Three problems remained.

1. **Blank Web screen (the page was loaded but hidden).** The phone draws the web page BEHIND the app's see-through layer. The app's root container had a solid dark background, which painted over it. On top of that, the page area was the whole screen, so the page sat under the top bar and the composer, and the touch guard (which checks that nothing covers the page) always decided "covered", so the page could never be scrolled or tapped.
   *Fix:* the page area is now measured as the free band between the top bar and the composer (`webViewportRect.ts`, and `data-axon-chrome` tags on `TopBar.tsx` and `Composer.tsx`). The app's dark background is cut away only in that band (`index.css`, set by `AxonWebScreen.tsx`), so the page shows and the bars keep their dark look. The measuring also stopped re-running on every loading-progress update.
2. **Text stayed after sending (my mistake from round 1).** Phone keyboards often leave a space after a word ("Tiktok "). I cleared the box only if it matched the searched text exactly, and the search uses the trimmed text ("Tiktok"), so it never matched. Now spaces at the start and end are ignored (`composerDrafts.ts`). Different text typed while the page opens is still kept.
3. **Tab cards of different sizes.** A card showed its picture frame only when it had a picture, so an empty "New tab" was shorter. Every card now always has the same picture frame (a small globe when there is no picture yet) and fills its grid cell (`WebTabCard.tsx`). All cards now match the taller size you liked.

## About the two Google tabs
Round 1's tab-creation fixes stop a single search from creating extra tabs. The extra Google tab and the blank "New tab" in your screenshot most likely came from several attempts (each earlier try, plus the "+" button, can leave a tab, and tabs are saved between runs). I could not reproduce a duplicate from one search. If a single search on a clean install still makes two tabs, tell me the exact steps.

## Not changed
Java, the autonomous browsing engine, Games, Code, Brain, `package.json`.

## Honest limits
Verified in a desktop browser with a fake phone layer (10/10 checks: page rectangle between the bars, dark background cut away only there, touch guard allows the page, text cleared). NOT verified on a real phone or with a real Android build. If the page is still blank on the phone after this, the remaining suspect is the Android window background behind the page, and a screenshot of that is the most useful evidence.
