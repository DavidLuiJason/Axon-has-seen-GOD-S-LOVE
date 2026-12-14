# ANDROID VERIFICATION

* **Android build produced: NO.** No Android SDK, Gradle or network here. The overlay script and the cloud workflow (`.github/workflows/axon.yml`) were not run.
* **Java compiled: NO.** No Java file was changed in this repair, so no new Java risk was added. The existing Java was only read.
* **Physical device test: NO.** Nothing was installed or run on a phone.
* `tests/browserOverlayApply.test.py` (overlay application) passes. This is not a build.

## What was and was not shown
* Shown (mocked native): the screen-side logic creates one native page, maps it to the right tab, loads the address in that tab's page, handles errors and slow replies, and keeps tabs in step with native events.
* Shown (desktop browser, mock Web service): the real Composer and App behave correctly.
* NOT shown: that a real Android WebView opens the page, that touch routing works, or the real timing of native events.

## Please check on the phone after the cloud build
1. Open Web, type `google`, tap the search button: the page opens in the Web area and the box empties.
2. Type something and press the keyboard search/Enter key: the page opens.
3. Turn on airplane mode, search: the tab should show the browser's own error page and the text should be handled normally. Note what you see.
4. Type text in Chat, switch to Web and Apps: the text must not follow.
5. Open two tabs, search in the second, switch to the first and back: each tab keeps its own page.

## Round 2: extra phone checks
6. After a search, the page must be visible between the top bar and the composer, and scrolling/tapping the page must work.
7. The text in the search box must disappear after you send, and the placeholder must come back.
8. In the tab switcher every card must be the same size, including an empty New tab.
9. Open the tab switcher and close it again: the page must come back (not a blank screen).
If the page is still blank: send a screenshot of the Web screen right after a search, and one of the tab switcher.
