# AGENTS.md — Ledgerline accounting app

## Roles

| Role | Responsibility | File ownership |
|---|---|---|
| Orchestrator | Dependencies, phase gates, integration, reporting | `AGENTS.md`, `PLANS.md`, `TASKS.yaml`, `DECISIONS.md` |
| Requirements Auditor | Coverage and ambiguity review | `REQUIREMENTS.md` (review), read-only elsewhere |
| UI Agent | Approved screens and client interactions | `public/**`, `demo/**`, `scripts/build-demo.mjs` |
| Backend/Accounting Agent | Persistence and accounting rules | `server/**`, `migrations/**`, `package.json` (with Orchestrator coordination) |
| QA Agent | Tests and evidence | `tests/**`, `TEST_PLAN.md`, `screenshots/**` |

## Global rules

1. The requirements registry in `REQUIREMENTS.md` is the single source of truth for acceptance criteria. Do not duplicate or weaken criteria elsewhere.
2. Every implementation task must reference requirement IDs. Every requirement must map to a task/test or an explicit deferral.
3. Stage 1 was a **UI prototype only**. Stage 2 connected it to Express 5 and built-in `node:sqlite`; Stage 3 added local access, multiple ledgers, and the four financial statements plus a supporting trial balance; Stage 4 added the active-ledger `.xlsx` export, draft-only Edit actions in the shipped app, sidebar ledger-control colors, and a demo-only posted-entry edit exception (D-042). Preserve the approved visual system and navigation unless the user approves a change.
4. Do not describe real persistence or posting as simulated. The banner must accurately describe the local database; “Reload data” only re-reads SQLite. The demo's PDF preview is simulated and must never create or download a file; its `.xlsx` export is a real download from in-memory sample data.
5. Preserve existing work. Do not delete or rewrite files outside the assigned ownership area without approval.
6. Use precise monetary arithmetic. Store integer cents; validate on the server; never use binary floating-point for money.
7. Posted entries are immutable in the shipped app. Corrections are reversals only. No silent edits or deletes. Edit actions are draft-only, and the editor refuses non-draft entries. **Demo exception:** the static public demo lets visitors edit posted entries in memory only (D-042); it keeps the entry `POSTED`, validates it as a posted entry, labels the exception, and resets on reload. The Express API and SQLite database keep posted entries immutable.
8. Do not invent tax, VAT, statutory, jurisdiction-specific, or period-close rules.
9. Run focused checks after each change. Never claim a test that did not run.
10. Keep dependencies minimal: Express at runtime, Node's built-in SQLite, and Playwright as a dev-only test dependency. Do not add a spreadsheet library; `public/js/xlsx.js` writes the workbook.
11. The `.xlsx` export covers the active ledger only. Write user text as inline strings (never formulas), numeric money from integer cents, and keep the demo's PDF output simulated.

## Runtime rules

- Run the app from this project folder with Node.js 24 or newer. The canonical local runtime is Windows Node in this folder; no WSL, NVM, or hard-coded home path is required.
- Project path: `C:\Users\Chaz Vincent Aurin\Downloads\koreanbananachicken\I FUCKED UP FOLDER\accounting-app`. Paths with spaces are supported: every script resolves the project root from its own file location, never from the shell's working directory.
- Commands: `npm start` / `npm run dev`, `npm run check`, `npm test`, `npm run test:unit`, `npm run test:e2e`, `npm run auth:reset-password -- <username>`, `npm run books:sample`, `npm run demo:build`.
- App URL: `http://127.0.0.1:3000`; default database: `data/accounting.sqlite`.
- Public demo: <https://derp28.github.io/AccountingSystem/>, built by `.github/workflows/pages.yml` on every push to `main` and force-published to the `gh-pages` branch, which Pages serves. `npm run demo:build` writes the static site to `docs/`, which is generated output and git-ignored. The demo runs the real UI against an in-memory engine (`demo/api.js`); it cannot persist data, resets on reload, and must say so.
- E2E URL: `http://127.0.0.1:3100`; E2E database: `data/e2e.sqlite` (reset by `scripts/e2e-server.mjs` on every run).
- The server binds loopback only and refuses non-loopback `HOST` values; container mode may bind `0.0.0.0` only when `LEDGERLINE_CONTAINER=1`, and the compose file publishes the host port on `127.0.0.1` only.
- The running app is gated by a local username/password. Passwords are scrypt hashes; sessions are server-side with an `HttpOnly`, `SameSite=Strict` cookie; mutations require an `X-CSRF-Token` header; five failures lock the account for 15 minutes. There is no public registration or email recovery; use `npm run auth:reset-password -- <username>` (which revokes sessions) for recovery.
- The `scripts/*.sh` files are thin wrappers for Linux/WSL/CI that delegate to the cross-platform `scripts/*.mjs` entry points. Put behavior in the `.mjs` files so every platform stays in sync.
- Playwright must be launched through `scripts/test-e2e.mjs` (or the `npm run test:e2e` wrapper). Install the browser once with `npx playwright install chromium`; Linux hosts without sudo may unpack the shared libraries with `scripts/setup-local-browser-libs.sh`.
- Windows has no POSIX signals: a killed server exits with `signalCode` set and `exitCode` null, and `fs.chmod` only toggles the read-only bit. Tests must not assume POSIX signals or `0600` file modes.
- Back up the database only while the server is stopped; copy `data/accounting.sqlite` (and its WAL sidecars if present) to a safe location.

## Phase gates

| Gate | Condition | Status |
|---|---|---|
| G0 Discovery | Environment verified. | Passed |
| G1 UI approval | UI checks pass and the user explicitly approves the UI. | Stage 1 passed 2026-10-20; Stage 2 UI approved 2026-10-20 |
| G2 Accounting | Stage 2 posting, immutability, reversal, persistence, security, and tests pass. | Technical criteria passed; Stage 2 UI approved 2026-10-20; policies D-016, D-018, D-019, D-021 approved |
| G3 Final | Product-wide final signoff and any later-stage scope. | Passed 2026-10-20 for current Stage 2 scope; later-stage scope authorized as Stage 3 |
| G4 Stage 3 | Local access, multiple ledgers, the four financial statements plus trial balance, print/PDF, and distribution implemented and verified; UI approved by the user. | Passed 2026-11-05: implemented and automatically verified 2026-11-02 (schema 7; 232 static checks, 41 backend tests, 9 E2E tests); UI approved by the user 2026-11-05 after the page-header and Chart of Accounts cleanups |
| G5 Public demo | Static GitHub Pages demo builds from the real UI and services, carries no persistence claims, simulates PDF output, and publishes on push. | Passed 2026-10-24; re-verified 2026-11-02 and deployed 2026-11-04: workflow run 41813634508 published `gh-pages` commit 1933306 from main `43c9326`; <https://derp28.github.io/AccountingSystem/> shows the five report tabs, all four statements, the simulated PDF preview, no page-header eyebrows, and the Chart of Accounts without per-account Normal balance/Balance columns |
| G6 Stage 4 | Active-ledger `.xlsx` export, draft-only Edit actions, and dark sidebar ledger controls implemented and verified in the live app and demo; Pages deployment rechecked. | Passed 2026-11-26: 245 static checks, 44 unit/integration tests, 10 E2E tests, `npm audit` 0, 47-file demo build; push `8e599a0`; workflow run 45743514475; `gh-pages` c02692b; live demo exported the ten-sheet workbook with no page or console errors. Docs-only follow-up `bb8a1c9` rebuilt the same demo (run 46809444800) and live checks passed. Post-G6 demo-only posted-entry editing added by T-435 on 2026-12-02; the live app remains draft-only |

## Definition of done

A task is DONE only when:

- its referenced acceptance criteria pass,
- required verification was actually executed,
- evidence is recorded in `TASKS.yaml` / `TEST_PLAN.md`,
- no blocking console errors, dead links, or misleading persistence claims remain.

## Current phase

**Stage 4 implemented and verified - real active-ledger `.xlsx` export, draft-only Edit actions in the shipped app, a demo-only posted-entry edit exception, and sidebar ledger-control color alignment.** Stage 3 remains approved and complete. The Reports page exports the active ledger as a ten-tab workbook (Summary, Chart of Accounts, Business Transactions, General Journal, Adjustments, Trial Balance, SOCI, SOE, SOFP, SOCF) in both the live app and the public demo. Drafts appear in the entry tabs with a Status column; statements use posted entries only and the current Reports basis/from/to/asOf filters. The client-side writer uses stored ZIP/OOXML with inline strings for user text and numeric money from integer cents, and no spreadsheet dependency was added. In the shipped app, Business Transactions, General Journal, and Adjustments expose Edit only on drafts; posted entries stay locked in the UI, API, and database. The public demo alone exposes Edit on posted entries, keeps them Posted, validates balance, recalculates the reports, and resets on reload; demo copy labels the exception. The Dashboard page header no longer duplicates the Quick actions card; its New journal entry and New transaction buttons were removed on 2026-12-02, while the card remains. The sidebar ledger selector and New ledger action now use dark sidebar surfaces with light text. Final local regression and demo browser export on 2026-11-26: 245 static checks, 44 unit/integration tests, 10 Playwright tests, `npm audit` 0, a rebuilt static demo (47 files; 16 entries, 2 ledgers, 34 accounts), and a real 82,576-byte ten-sheet demo download with zero formula tags. The demo's `.xlsx` download is real sample data; its PDF preview remains simulated and creates no file. Pages deployment and the live-demo recheck passed on 2026-11-26: push `8e599a0`, workflow run 45743514475, and `gh-pages` commit c02692b; the live demo downloaded the same ten-sheet workbook and showed the dark sidebar ledger controls with no page or console errors. A docs-only follow-up `bb8a1c9` rebuilt the same demo on 2026-12-02 (workflow run 46809444800); live export and sidebar checks still passed at `?v=bb8a1c9`. Post-G6 demo-only edit verification on 2026-12-02: 247 static checks, 46 unit/integration tests, 10 E2E tests, a 48-file demo build, and a browser check showing Edit on 10/10 posted Business Transactions, 16/16 General Journal entries, and 6/6 Adjustments; editing JE-000001 kept it Posted and updated the journal with no page or console errors. Period close, other export formats, multi-currency, tax/VAT, and statutory rules remain deferred.

## Stage 3 record

**Stage 3 approved and complete — local access, multiple ledgers, four financial statements, print/PDF, and self-hosted distribution.** Stage 2 remains the approved accounting core. Stage 3 adds a local username/password gate (scrypt, server-side sessions, CSRF, lockout, offline reset), one local account owning multiple ledgers with database isolation triggers, and a Reports page with the Statement of Comprehensive Income (SOCI), Statement of Owner's Equity (SOE), Statement of Financial Position (SOFP), Statement of Cash Flows (SOCF), and a supporting trial balance, all on an unadjusted/adjusted basis. The live app prints the active statement or all four statements through the browser print dialog; the public demo shows a clearly labeled simulated PDF preview and creates no file (D-038). Distribution is source on GitHub plus self-hosted Docker/release copies, plus the static interactive demo on GitHub Pages (D-034) that cannot persist data and says so. The runtime is localized to this folder (D-032): Windows Node 24 with no WSL/NVM dependency, cross-platform `scripts/*.mjs` entry points, and bash wrappers for Linux/CI. The starter Chart of Accounts is the AAA Computer Services chart (D-035): 17 accounts across the five categories, with 104 Accumulated Depreciation - Office Equipment documented as a contra asset. Migration 007 adds `cash_flow_class` to every account with a five-value CHECK and classifies the starter chart; accounts default to operating, equity to financing, and the class is editable on the account form (D-036). `server/lib/seed-accounts.js` seeds the chart into new ledgers, and migration `006_starter_chart.sql` applies it to the migration-created ledger only while that ledger has no journal entries, so posted history is never relabelled. Automated verification on 2026-11-02 in this folder: 232 static checks, 41 backend tests, 9 Playwright tests, `npm audit` 0, plus a rebuilt static demo seeded through the real services (16 entries, 2 ledgers, 34 accounts). The demo's sample transactions are the owner's December 2023 set plus the 31 December adjusting entries (`demo/books.js`); its report controls open on that sample period. Migration 007 was applied to the live database on 2026-11-02 after backing it up to `data/backups/pre-007-20261102/` (schema 7). The Stage 3 UI was approved by the user on 2026-11-05. Period close, exports, multi-currency, tax/VAT, and statutory rules remained deferred at Stage 3; Stage 4 authorized the `.xlsx` export, draft Edit actions, and sidebar color fix described above. No other later-stage scope is authorized.
