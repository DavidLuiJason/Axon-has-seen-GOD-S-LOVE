# AXON Code, D56 part 5 (2026-12-11): the AI Studio screen prompt. Includes parts 1 to 4a.

## Added
- `AXON_CODE_AI_STUDIO_SCREEN_PROMPT.md` V2: replaces the earlier prompt. AI Studio re-styles only `ui/index.html` and `ui/workbench.css` (behaviour untouched, so the 17 browser proofs still apply) and creates one app screen file, `AxonCodeScreen.tsx`, given line by line.
- `tools/check-skin.mjs`: automatic static judge (ids, data attributes, head and scripts, colours, fonts, forbidden developer words, motion).
- `tests/skin-gate.integration.py`: automatic phone-size layout judge (412 x 915): no page scroll, 44 px controls, nothing off screen, text colour, controls do not move while typing.
- `docs/AXON_CODE_SKIN_BASELINE.json` and `docs/AXON_CODE_SKIN_STATUS.txt` (PENDING). Once the new look is applied and the judges pass, the status is set to APPLIED and the Node tests keep the page honest in every cloud run.

- `tools/check_skin.py`: the same static judge in plain Python (no Node needed), for tools that cannot run Node. A Node test proves both judges give identical answers on 17 cases.
- `AXON_CODE_APPLY_MERGE.py`: applies this zip to a copy of the repository safely (checks every file first, stops on any conflict, writes a new repository zip).

## Measured here
- Today's page fails the judges on purpose: 110 static problems (90 colours, 3 fonts, 16 developer words, 1 motion) and 53 layout problems (small buttons, text colour). That is the list AI Studio must clear.
- Node: 1,510 tests, 1,504 pass, 6 fail (the Git safety tests; this builder's Git hides repository settings).

## Not covered by the prompt
- The editor's own colours and the texts the page writes while it runs are set in code, not in the two files. They are aligned in a later code step.
- Connecting the new screen to the tool list and navigation is a root-file job (held with the brain and chat work).

## D56 review of the applied look (2026-12-13)
- The delivered style hid 17 controls (Delete, Rename, Move, Copy, Cut, Paste, Clear, Select all, Save all, Undo delete, Download, Share, Preview web, Export, Command palette, Refresh, information). All are shown again; rows wrap and the two button areas scroll up and down.
- The layout judge now also refuses hidden controls. Status set to APPLIED.
- Checked: check_skin.py PASS; layout judge PASS at 412 x 915 with a stand-in editor (the real editor library was not available).
- Not run: check-skin.mjs and the two skin Node tests (jsdom not available), the browser proofs, the cloud build, the phone.
- Still open: developer words written by page code (for example "CodeMirror 6" in the status line), editor colours set in engines.js, the built page is not yet inside the app, the tool stays coming soon.
- The V2 screen prompt named above is not in this set; the repository keeps the earlier prompt file.
