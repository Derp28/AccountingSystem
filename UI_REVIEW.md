# UI_REVIEW.md — Stage 1, Stage 2, Stage 3, and Stage 4 records

**Stage 1 status:** Approved by the user on 2026-10-20.
**Stage 2 status:** UI approved and final product signoff accepted by the user on 2026-10-20.
**Stage 3 status:** Approved by the user on 2026-11-05. Implemented and automatically verified on 2026-11-02; UI review fixes, the user-requested page-header cleanup, and the Chart of Accounts column cleanup applied 2026-11-04.
**Stage 4 status:** Implemented on 2026-11-25 at the user's request and automatically verified locally and on the live Pages demo on 2026-11-26: real active-ledger `.xlsx` export, draft-only Edit actions in the shipped app, and sidebar ledger-control color alignment. A post-G6 demo-only posted-entry edit exception was added on 2026-12-02 (D-042, T-435).
**Build:** Stage 4 local Express + SQLite app using the approved Stage 1/2/3 visual system, adding a real `.xlsx` export of the active ledger, draft-only Edit actions in the three entry lists of the shipped app, a demo-only posted-entry edit exception, and dark sidebar ledger controls.
**Reviewer:** User approved the Stage 1, Stage 2, and Stage 3 UI (Stage 3 on 2026-11-05) and requested the Stage 4 changes on 2026-11-25. The implementation team produced the Stage 4 automated evidence and reviewed the resulting screens at 1440 and 390 px.

## Launch

From this project folder, with Windows Node.js 24 or newer:

```powershell
npm start
```

Open `http://127.0.0.1:3000`. Use `npm run dev` for the auto-restarting development server. The app requires a local username/password; the first run shows the claim screen.

The database is `data/accounting.sqlite`. It is created on first launch and persists across restarts. The E2E suite uses `data/e2e.sqlite` on port 3100 and must not be confused with the real local database.

## Stage 2 UI changes while preserving the approved layout

- The persistent banner now says **Saved locally**, names `data/accounting.sqlite`, states that posted entries are immutable and corrections use reversals, and offers **Reload data**.
- “Reload data” re-reads SQLite after confirmation; it deletes nothing. It replaced the ambiguous “Start over” action.
- Onboarding, dashboard, Chart of Accounts, Business Transactions, General Journal, Adjustments, settings, dialogs, toasts, and mobile navigation keep the approved ledger-paper design.
- Workspace setup is a dedicated full-screen Step 2 instead of a dialog layered over the dashboard. After profile registration the form appears immediately; at widths of 1000 px or less the decorative panel is removed and the form starts at the top of the viewport.
- Loading, empty, server-error, validation, pending, and success states now reflect real API responses.
- In the shipped app, posted entries expose view/reverse actions only; drafts remain editable/deletable. The public demo alone adds Edit on posted entries (D-042).
- Workspace settings rename the profile/workspace and change the display currency with server validation.
- No simulated-action claims remain.

## Stage 2 automated UI evidence

Command: `npm run test:e2e`

Result: **5/5 passed at the Stage 2 gate** (critical path, settings rename, mobile navigation, XSS, screenshots). The critical path starts at 390 px, verifies that Step 2 is full-screen with no open dialog and that the setup card fits above the fold, then continues at 1280 px. See `TEST_PLAN.md` for exact coverage.

Screenshots at the required widths:

- Setup 1440×900: `screenshots/setup-1440.png`
- Setup 390×844: `screenshots/setup-390.png`
- Desktop 1440×900: `screenshots/dashboard-1440.png`, `accounts-1440.png`, `transactions-1440.png`, `journal-1440.png`, `adjustments-1440.png`
- Tablet 768×1024: `screenshots/dashboard-768.png`, `accounts-768.png`, `transactions-768.png`, `journal-768.png`, `adjustments-768.png`
- Mobile 390×844: `screenshots/dashboard-390.png`, `accounts-390.png`, `transactions-390.png`, `journal-390.png`, `adjustments-390.png`
- Mobile drawer: `screenshots/mobile-navigation-390.png`

The browser run also asserts no page errors, no page-level horizontal overflow at 390 px, Escape-to-close navigation, and that markup entered as account text renders as inert text.

## Stage 3 UI changes while preserving the approved layout

- A **first-run claim screen** replaces the Stage 2 two-step onboarding: display name, username, password (with confirmation), first ledger name, and currency. It fits a 390 px viewport with no horizontal scroll.
- A **sign-in screen** appears when the install is locked or signed out. It keeps the same ledger-paper styling and shows the local-only privacy note.
- The sidebar gains a **ledger switcher** (`Ledger` select) and a **Lock now** control. A **New ledger** action opens the existing modal pattern for name and currency.
- Settings gains **Lock now** and **Sign out** actions and renames “workspace” wording to “ledger” where it refers to the active set of books.
- A new **Reports** page (`/reports`) adds five abbreviated tabs — SOCI, SOE, SOFP, SOCF, and a supporting TB — with full statement names on hover/focus and in accessible labels and headings. The four statements and the trial balance share an **Adjusted / Unadjusted** basis toggle, as-of/period date inputs, and a Refresh control, and keep the ledger-paper card design.
- **Cash-flow activity** is editable on the account form. The starter chart classifies cash accounts as cash, equipment and supplies as investing, accumulated depreciation as non-cash, and equity/notes as financing.
- The **Chart of Accounts** table lists Code, Account, Status, and Actions. Each category header retains a Group balance total; per-account Normal balance and Balance columns are not shown.
- The live app prints the active statement or all four statements through the browser's **Print / Save as PDF** dialog, with a letterhead and without application chrome.
- The public demo at <https://derp28.github.io/AccountingSystem/> runs the same UI against an in-memory engine. It cannot persist data, resets on reload, says so, and shows a labeled simulated PDF preview instead of creating a file.
- The dashboard trial-balance card links to the Reports page.

## Stage 3 automated UI evidence

Command: `npm run test:e2e`

Result: **9/9 passed** (claim/sign-in/lock, ledger switching, critical path, rename, mobile navigation, reports, XSS, screenshots). The claim screen is checked at 390 px for fit and inline validation. The 2026-11-04 run also passed **232/232 static checks** and **41/41 backend tests** after the review fixes. See `TEST_PLAN.md` for exact coverage.

The 2026-11-04 UI review found and fixed two presentation defects in the live UI:

- The report status chip was light-on-light on the statement cards; it now uses dark green ink on a light green pill (computed `rgb(31, 77, 58)` on `rgb(226, 238, 230)`), with a red variant for a failed check.
- The mobile drawer's close button sat beneath the persistent banner at scroll top; the drawer and its backdrop now layer above the banner, so the close button is visible and clickable, and the drawer still closes with Escape.

The report body is now exposed as a labelled `tabpanel` (`role="tabpanel"`, `aria-labelledby` pointing at the active tab). The demo was rebuilt and the screenshots were regenerated; no page errors were recorded. The review build was deployed on 2026-11-04 as commit `8895072` (workflow run 41755729378, `gh-pages` commit 615b618); a fresh Chromium context verified the five tabs, all four statement totals, the fixed chip, the tabpanel label, the simulated preview with no download, and the mobile drawer close button at scroll top.

The 2026-11-04 final review pass also applied the user's request to remove the redundant page eyebrow labels ("Dashboard", "Reports", and similar). The shared `pageHeader` component now renders only the title, description, and actions; all six page views stopped passing an eyebrow. Modal eyebrows such as "Chart of accounts" and "Demo only" remain. The same build keeps the mobile report status chip on one line (`white-space: nowrap`) and wraps it below the statement title at narrow widths. Verification after the change: 232/232 static checks, 41/41 backend tests, and 9/9 Playwright tests; the demo rebuilt to 44 files (16 entries, 2 ledgers, 34 accounts). A 1440/390 px browser pass found zero `.page-header .eyebrow` elements on Dashboard, Chart of Accounts, Business Transactions, General Journal, Adjustments, and Reports, and the SOE chip measured 172.3 by 27.25 px with `white-space: nowrap`; no page errors. The final build was pushed as commit `22cad53`; workflow run 41800659639 succeeded and published `gh-pages` commit c737923. A fresh Chromium context at <https://derp28.github.io/AccountingSystem/?v=22cad53> found zero page-header eyebrows on all six pages at 1440 px and on Reports at 390 px, measured the SOE chip at 172.3 by 27.25 px with `white-space: nowrap`, and saw the simulated-PDF no-file note; no page errors.

The 2026-11-04 review also applied the user's request to remove the Normal balance and Balance columns from the Chart of Accounts table. Each row now shows Code, Account, Status, and Actions; the category header retains its Group balance summary. The account editor's help text explaining that normal balance is derived from the category remains. Verification: 232/232 static checks, 41/41 backend tests, and 9/9 Playwright tests; screenshots were regenerated and the demo rebuilt to 44 files (16 entries, 2 ledgers, 34 accounts). A 1440/390 px browser pass found no Normal balance or Balance column headers, the group balance summary still present, and no page errors. The cleanup was pushed as commit `43c9326`; workflow run 41813634508 succeeded and published `gh-pages` commit 1933306. A fresh Chromium context at <https://derp28.github.io/AccountingSystem/?v=43c9326#/accounts> verified the Code/Account/Status/Actions headers, no Normal balance or Balance headers, the ₱128,950.00 Group balance summary, the demo's no-persistence note, and no page or console errors at 1440 and 390 px; Reports still shows all five tabs.

Screenshots at the required widths now include the Reports page:

- Desktop 1440×900: `screenshots/dashboard-1440.png`, `accounts-1440.png`, `transactions-1440.png`, `journal-1440.png`, `adjustments-1440.png`, `reports-1440.png`
- Tablet 768×1024: `screenshots/dashboard-768.png`, `accounts-768.png`, `transactions-768.png`, `journal-768.png`, `adjustments-768.png`, `reports-768.png`
- Mobile 390×844: `screenshots/dashboard-390.png`, `accounts-390.png`, `transactions-390.png`, `journal-390.png`, `adjustments-390.png`, `reports-390.png`
- Mobile drawer: `screenshots/mobile-navigation-390.png`

The screenshots were regenerated after the page-header and Chart of Accounts cleanups; each page header starts with the page title, and the accounts table shows Code, Account, Status, and Actions.

## Stage 4 UI changes (2026-11-25)

- The Reports page gains an **Export .xlsx** action next to Print. It downloads a real ten-tab workbook for the active ledger in both the live app and the public demo. The demo note now says the `.xlsx` export is real while PDF previews remain simulated.
- In the shipped app, Business Transactions and General Journal rows show an **Edit** action only for drafts, and Adjustments cards show **Edit** only for drafts. Posted and reversed entries keep view/reverse actions and cannot be opened in the editor. In the public demo alone, posted rows/cards and the entry detail also expose **Edit**; the editor title, note, save toast, page copy, and demo banner label the exception, and the entry stays Posted.
- The editor now shows existing draft line amounts with correct totals immediately on open; editing and saving a draft preserves its lines and values.
- The sidebar ledger selector and **New ledger** action now use dark translucent surfaces, light text, visible borders, and dark native select options, matching the green sidebar instead of appearing as a light paper block.
- The sidebar selector computes `background-color: rgb(15, 43, 33)` and `color: rgb(248, 242, 230)` in Chromium; the New ledger action uses light text and a dashed translucent border.
- The Dashboard page header no longer duplicates the Quick actions card; the **New journal entry** and **New transaction** buttons were removed at the user's request on 2026-12-02. The Quick actions card still offers Record a sale, Record a purchase, New journal entry, and Make an adjustment.

## Stage 4 automated UI evidence

Command: `npm run test:e2e`

Result: **10/10 passed**. The critical-path test edits a transaction, journal, and adjustment draft through the new actions, asserts posted rows/cards have no Edit action in the shipped app, and verifies the sidebar selector's dark background and light foreground on the 390 px drawer. The reports spec downloads and inspects a real `.xlsx` workbook. The full regression also passed **247/247 static checks**, **46/46 unit/integration tests**, and `npm audit` 0.

The built demo was served from `docs/` and its Reports page downloaded `ledgerline-general-ledger-2023-2023-12-31.xlsx` (82,576 bytes). The workbook has all ten sheet names, 849 inline-string cells, and zero `<f>` formula tags. The demo banner states that PDF previews are simulated while the `.xlsx` export downloads a real workbook from the sample data.

Post-G6 demo-only edit verification on 2026-12-02: the rebuilt 48-file demo showed **Edit** on 10/10 posted Business Transactions, 16/16 General Journal entries, and 6/6 Adjustments. Opening JE-000001 showed the title "Edit entry JE-000001" and the demo-only note; changing the memo to `Owner investment (demo edit)` kept the row Posted and updated the General Journal, with no page or console errors. The live Express app's E2E run still showed no Edit on posted entries.

The Stage 4 build was pushed as `8e599a0`; Pages workflow run 45743514475 succeeded and published `gh-pages` commit c02692b. A fresh Playwright Chromium context at <https://derp28.github.io/AccountingSystem/?v=8e599a0#/reports> downloaded the same ten-sheet workbook, found the Export .xlsx button visible, computed the ledger selector at `rgb(15, 43, 33)` on `rgb(248, 242, 230)`, and recorded no page or console errors. A docs-only follow-up `bb8a1c9` rebuilt the same demo on 2026-12-02 (workflow run 46809444800); the live export and sidebar checks still passed at `?v=bb8a1c9`.

Screenshots were regenerated at 1440×900, 768×1024, and 390×844. `transactions-1440.png` and `transactions-390.png` show the draft Edit action; `mobile-navigation-390.png` shows the dark ledger selector and New ledger action; `adjustments-1440.png` shows posted cards without Edit.

## Stage 3 review checklist (evidence-backed; approved 2026-11-05)

- [x] First launch shows the claim screen; a valid claim creates the account, ledger, and session.
- [x] Invalid claim input shows inline errors and `aria-invalid` (short password, mismatched confirmation, missing ledger name).
- [x] “Lock now” shows the sign-in screen (not first-run setup); a wrong password shows a generic error.
- [x] The sidebar exposes a ledger switcher and a New ledger action; switching changes the active ledger.
- [x] A new ledger receives its own seeded Chart of Accounts and starts with no entries.
- [x] The Reports page shows the Statement of Comprehensive Income (SOCI), Statement of Owner's Equity (SOE), Statement of Financial Position (SOFP), Statement of Cash Flows (SOCF), and a supporting trial balance on a shared adjusted/unadjusted toggle.
- [x] Report tabs show only SOCI/SOE/SOFP/SOCF/TB; hovering or keyboard-focusing a tab shows the full statement name, and full names are used in accessible labels and statement headings.
- [x] The report body is a labelled `tabpanel` linked to the active tab.
- [x] Report status chips are readable on the light statement cards, including the long “Ties to the balance sheet” label.
- [x] Report status chips stay on one line and wrap below the statement heading at 390 px.
- [x] Page headers show the page title without a redundant eyebrow label; modal eyebrows remain.
- [x] The live app prints the active statement or all four statements through the browser's Print / Save as PDF dialog, with a letterhead and without application chrome.
- [x] The public demo's PDF action opens a clearly labeled simulated preview with a disabled Save as PDF button and says that no file is created or downloaded.
- [x] Cash-flow activity is editable on the account form; the starter chart classifies equipment and supplies as investing, cash accounts as cash, and depreciation as non-cash.
- [x] Zero-balance accounts are hidden; the SOFP shows a computed accumulated-earnings line and a balanced indicator.
- [x] Chart of Accounts rows show Code, Account, Status, and Actions without per-account Normal balance or Balance columns; the category Group balance summary remains.
- [x] Desktop, tablet, and mobile layouts remain usable; the mobile drawer's close button is reachable at scroll top; no console errors.
- [x] **User approval of the Stage 3 UI** — approved 2026-11-05.

## Stage 4 review checklist (evidence-backed)

- [x] Reports exposes **Export .xlsx** and downloads a real workbook in the live app and demo.
- [x] The workbook has ten tabs: Summary, Chart of Accounts, Business Transactions, General Journal, Adjustments, Trial Balance, SOCI, SOE, SOFP, and SOCF.
- [x] Entry tabs include drafts with a Status column; statements use posted entries only.
- [x] In the shipped app, draft rows in Business Transactions and General Journal expose Edit; posted/reversed rows do not.
- [x] In the shipped app, draft adjustment cards expose Edit; posted/reversed cards do not.
- [x] In the public demo alone, posted rows/cards and the entry detail expose Edit; posted edits stay in memory, keep POSTED status, require balance, recalculate the reports, and reset on reload. The demo labels the exception.
- [x] Editing a draft shows its existing line amounts and totals, and saving updates the row/card.
- [x] The sidebar ledger selector and New ledger action use the dark sidebar surface with readable light text.
- [x] Mobile drawer and desktop layouts remain usable with no page errors.
- [x] The demo still says PDF previews are simulated and creates no PDF; its `.xlsx` download is real sample data.
- [x] The live GitHub Pages demo downloads the ten-sheet workbook and keeps the dark sidebar ledger controls with no page or console errors.

### Minor observations (non-blocking)

- The demo repeats its non-persistence notice in the demo banner and the sidebar, and retains a small “Local” pill. The wording is accurate but could be tightened in a later polish pass.
- Report tabs support Tab/Shift+Tab and Enter/Space, but not arrow-key roving focus.
- The Reports page still opens on the supporting trial balance by default, preserving the Stage 2 landing state; the four statements are one click away.

## Stage 1 approval record

- [x] **Approved for Stage 2** — the user confirmed the UI was acceptable and authorized SQLite/backend work.
- Approved by: User
- Date: 2026-10-20
- Requested change applied: use the hundreds series for account codes
  (100 Cash, 110 Accounts Receivable, 120 Prepaid Expenses, 150 Equipment,
  200 Accounts Payable, 210 Accrued Liabilities, 300 Owner's Equity,
  400 Service Revenue, 500 Operating Expenses, 510 Rent Expense).
- Stage 1 evidence: 59 static checks passed and the focused UI review was
  completed before approval.

## Stage 2 approval record

- [x] **Approved** — the user approved the Stage 2 UI on 2026-10-20 and authorized proceeding.
- [x] **Final product signoff** — the user accepted the current Stage 2 scope on 2026-10-20. No later-stage features were authorized.
- Approved by: User
- Scope: Stage 2 UI, including the full-screen Step 2 workspace setup and responsive layouts.
- Evidence: 5/5 Playwright tests, 137/137 static checks, screenshots at 1440, 768, and 390 px.
- Accounting policies D-016, D-018, and D-019 were confirmed on 2026-10-20. D-018 now enforces category hundred-series codes; see `DECISIONS.md` and migration `003_account_code_ranges.sql`.

## Post-signoff change record — sequential account codes

- Request (2026-10-20): codes increment by one within each category, starting with Cash `100` and Accounts Receivable `101`, and the next code is prefilled when adding an account.
- Implemented as `D-021`: seeded codes are now assets `100–103`, liabilities `200–201`, equity `300`, revenue `400`, expenses `500–501`; new accounts prefill the next unused code in the selected category and remain editable.
- Applied through migration `004_sequential_seed_codes.sql`. The live database migrated to schema version 4 with profile, workspace, and the ten seeded accounts preserved; no journal entries existed.
- Evidence after the change: 138/138 static checks, 30/30 backend tests, 5/5 Playwright tests including the prefilled `104`/`502` assertions.

## Stage 2 review checklist (evidence-backed)

The checklist below records the acceptance checks. Automated coverage is in `TEST_PLAN.md`; the user approved the resulting UI on 2026-10-20.

- [x] First launch shows onboarding; an existing profile/workspace skips it after restart.
- [x] After profile registration, Step 2 opens full-screen in front of the user; at 390 px the setup form starts above the fold.
- [x] Banner accurately says data is saved locally and “Reload data” deletes nothing.
- [x] Profile/workspace settings rename values and the change survives reload.
- [x] Chart of Accounts CRUD, deactivation, search, and filters work against SQLite.
- [x] A balanced transaction can be saved as a draft and posted; totals update.
- [x] An unbalanced or inactive-account entry is rejected with a clear inline error.
- [x] Journal and transactions show the same posted entry; drafts are excluded from balances.
- [x] Adjustments require a type and reason and post through the same ledger.
- [x] Posted entries cannot be edited/deleted; reversal requires a reason and is linked.
- [x] Dashboard equation and trial balance remain balanced after reversal.
- [x] Desktop, tablet, and mobile layouts remain usable; mobile drawer closes with Escape.
- [x] No console errors or misleading success messages.

## Known UI limitations

- Period close, export formats other than the Stage 4 `.xlsx` workbook, automated adjustments, tax, multi-currency conversion, and roles/sharing are not present.
- The password protects the running app, not the SQLite file; the access screen states that data-at-rest protection needs full-disk encryption.
- There is no email recovery or reset link; recovery is the offline `npm run auth:reset-password` command.
- Ledgers are separate sets of books, not a multi-user workspace.
- The dashboard is a snapshot plus trial balance, not a formal statement package; the Reports page holds the statements.
- Error states are practical server messages, not a full offline/conflict-resolution workflow.
- Screenshots are synthetic E2E data and may include a keyboard focus ring on the page heading.
- Automated accessibility coverage is targeted; no axe or screen-reader audit is claimed.
- Report tabs do not implement arrow-key roving focus; Tab/Shift+Tab and Enter/Space work, and the report body is a labelled tabpanel.
- The Stage 3 UI was approved by the user on 2026-11-05; the remaining observations above are non-blocking.

## Feedback

Stage 2 UI and final product scope were approved by the user on 2026-10-20. Accounting policies D-016, D-018, and D-019 were confirmed the same day; D-018 range enforcement is implemented and tested. After signoff, the user requested +1 per-category account codes; D-021 implements the sequential seed codes and editable next-code prefill, recorded above.

**Stage 3 (2026-10-21, extended 2026-11-02):** the user requested a local username/password login, multiple ledgers under one local account, the four adjusted/unadjusted financial statements plus a supporting trial balance, browser print/PDF, and self-hosted distribution. That scope is implemented, documented in `DECISIONS.md` (D-022..D-038), and automatically verified. The public demo is deployed at <https://derp28.github.io/AccountingSystem/>.

**Stage 3 UI review (2026-11-04):** the implementation team reviewed the live app and the demo at desktop, tablet, and mobile widths. The review fixed the report-chip contrast and the mobile drawer close-button layering, added tabpanel semantics, rebuilt the demo, and reran 232 static checks, 41 backend tests, and 9 Playwright tests. The user approved the Stage 3 UI on 2026-11-05.

**Stage 3 page-header cleanup (2026-11-04):** the user asked to remove the redundant "Dashboard"/"Reports" eyebrow labels from every page and tab. The shared page header now renders only the title and description, all six page views dropped their eyebrow argument, and modal eyebrows were retained. The mobile report status chip wrap fix was included in the same build. Verification: 232/232 static checks, 41/41 backend tests, 9/9 Playwright tests, and a browser pass at 1440/390 px with no page eyebrows and a single-line SOE chip. The user approved the resulting Stage 3 UI on 2026-11-05.

**Stage 3 Chart of Accounts cleanup (2026-11-04):** the user asked to remove the Normal balance and Balance columns from the Chart of Accounts table. The table now shows Code, Account, Status, and Actions, while each category header keeps its Group balance summary; the editor still explains category-derived normal balance. Verification: 232/232 static checks, 41/41 backend tests, 9/9 Playwright tests, screenshots regenerated, demo rebuilt to 44 files, and no page errors. Deployed as `43c9326`; workflow run 41813634508 published `gh-pages` commit 1933306, and the live site was rechecked at 1440/390 with the reduced table, the Group balance summary, five report tabs, and no page or console errors. The user approved the resulting Stage 3 UI on 2026-11-05.

**Stage 3 approval (2026-11-05):** the user approved the Stage 3 UI. Gate G4 is passed and Stage 3 is complete; no further Stage 3 UI work is pending. Period close, exports other than the Stage 4 `.xlsx` workbook, multi-currency, tax/VAT, and statutory rules remain deferred and unauthorized.

**Stage 4 changes (2026-11-25):** the user requested a real `.xlsx` export for the live app and demo, color alignment for the sidebar ledger selector and New ledger action, and Edit buttons in Business Transactions, General Journal, and Adjustments without allowing posted entries to be edited. All three are implemented and automatically verified: 245/245 static checks, 44/44 unit/integration tests, 10/10 Playwright tests, and `npm audit` 0. The demo exports only its in-memory sample data and continues to simulate PDF output. Deployed as `8e599a0` through workflow run 45743514475 (`gh-pages` c02692b); the live demo export and dark sidebar controls were rechecked with no page or console errors.

**Stage 4 demo-only edit extension (2026-12-02):** the user then asked for Edit buttons so demo visitors can edit the sample general journal entries, adjustments, and business transactions without changing the shipped app. The public demo now allows posted-entry edits in memory (D-042). The live app remains draft-only in the UI, API, and database. Verification: 247/247 static checks, 46/46 unit/integration tests, 10/10 Playwright tests, a 48-file demo build, and a browser check showing Edit on 10/10 posted Business Transactions, 16/16 General Journal entries, and 6/6 Adjustments; a posted JE-000001 edit stayed Posted and updated the journal with no page or console errors. Deployed as `771e110`; Pages workflow run 46814363861 succeeded and published `gh-pages` commit b9111de. The live demo at <https://derp28.github.io/AccountingSystem/?v=771e110> repeated the 10/10, 16/16, and 6/6 Edit checks; editing JE-000001 to `Owner investment (live demo edit)` kept it Posted and appeared in the journal, with no page or console errors.

**Stage 4 dashboard header cleanup (2026-12-02):** the user asked to remove the **New journal entry** and **New transaction** buttons from the top-right of the Dashboard page header. Both header actions are gone; the separate Quick actions card remains unchanged. Verification: 247/247 static checks, 10/10 Playwright tests, and the regenerated dashboard screenshots at 1440, 768, and 390 px show no page-header action buttons. The built demo reported 0 page-header buttons, 4 Quick actions, and no page or console errors. Deployed as `771e110` through workflow run 46814363861 (`gh-pages` b9111de); the live demo dashboard also reported 0 page-header actions and 4 Quick actions with no page or console errors.
