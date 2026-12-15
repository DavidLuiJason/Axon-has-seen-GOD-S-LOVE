# NOT RUN and blocked — P00

## NOT_RUN

- `npm run test:all` — NOT_RUN. The required local `tsx` runner and repository dependencies are unavailable; no package was installed or downloaded.
- Repository lint — NOT_RUN. No package install or dependency mutation was allowed.
- Repository build / Vite build — NOT_RUN. Vite dependencies are not installed in the supplied source copy.
- Android APK build — NOT_RUN.
- Physical-device install and exercise — NOT_RUN.
- Live chat-to-Brain integration — NOT_RUN. P00 is not imported into live chat.
- Real Bus/receiver integration — NOT_RUN. Only the in-memory test FakeBus was exercised.
- Workflow v2, DurableStore, WARDEN/PEP, Council, Assurance, GENESIS, TRACE and CapabilityAdapter production integration — NOT_RUN.
- End-to-end tests for all 51 receiver algorithms — NOT_RUN.

## Blocked by ownership / later carrier parts

All 153 row-specific behavior obligations are not globally accepted by P00. `OBLIGATION_STATUS.csv` records the exact status per ID. Three obligations have direct P00 contract guard coverage; several more have only a partial schema/routing facet covered. The rest remain `BLOCKED_CARRIER_BEHAVIOR` pending their listed carrier parts and independent test oracles.

The Director's Phase 0 baseline record reports the pre-existing source test baseline as 386 files: 356 passed, 16 package-load failures, 7 timeouts and 7 failures. That is a Phase 0 historical baseline, not a fresh run in this P00 job.
