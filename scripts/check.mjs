import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  SOURCE_TYPES,
  buildTrialBalance,
  categoryTotals,
  entryTotalCredit,
  entryTotalDebit,
  getAccountByCode,
  postedEntries,
  trialBalanceTotals,
} from "../public/js/accounting.js";
import { MOCK_ACCOUNTS, MOCK_ENTRIES } from "../public/js/mock-data.js";
import { DEFAULT_ACCOUNTS } from "../server/lib/seed-accounts.js";

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];
const passes = [];

function pass(message) {
  passes.push(message);
}

function fail(message) {
  failures.push(message);
}

function walk(directory) {
  return readdirSync(directory).flatMap((name) => {
    const full = path.join(directory, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const requiredFiles = [
  "public/index.html",
  "public/css/tokens.css",
  "public/css/app.css",
  "public/js/app.js",
  "public/js/router.js",
  "public/js/state.js",
  "public/js/api.js",
  "public/js/mock-data.js",
  "public/js/accounting.js",
  "public/js/format.js",
  "public/js/dom.js",
  "public/js/icons.js",
  "public/js/xlsx.js",
  "public/js/ledger-export.js",
  "public/js/download.js",
  "public/js/components/nav.js",
  "public/js/components/modal.js",
  "public/js/components/toast.js",
  "public/js/components/ui.js",
  "public/js/components/entry-form.js",
  "public/js/components/entry-detail.js",
  "public/js/components/setup.js",
  "public/js/views/onboarding.js",
  "public/js/views/workspace-setup.js",
  "public/js/views/dashboard.js",
  "public/js/views/accounts.js",
  "public/js/views/transactions.js",
  "public/js/views/journal.js",
  "public/js/views/adjustments.js",
  "public/js/views/auth.js",
  "public/js/views/reports.js",
  "server/index.js",
  "server/app.js",
  "server/db/connection.js",
  "server/db/migrations.js",
  "server/lib/errors.js",
  "server/lib/money.js",
  "server/lib/validation.js",
  "server/lib/seed-accounts.js",
  "server/middleware/security.js",
  "server/middleware/auth.js",
  "server/routes/index.js",
  "server/routes/auth.js",
  "server/routes/ledgers.js",
  "server/routes/reports.js",
  "server/routes/setup.js",
  "server/routes/accounts.js",
  "server/routes/entries.js",
  "server/routes/dashboard.js",
  "server/services/bootstrap.js",
  "server/services/setup.js",
  "server/services/accounts.js",
  "server/services/entries.js",
  "server/services/reports.js",
  "server/services/auth.js",
  "migrations/001_core.sql",
  "migrations/002_seed_accounts.sql",
  "migrations/003_account_code_ranges.sql",
  "migrations/004_sequential_seed_codes.sql",
  "migrations/005_local_auth_multi_ledger.sql",
  "migrations/006_starter_chart.sql",
  "migrations/007_cash_flow_classes.sql",
  "scripts/reset-password.mjs",
  "scripts/build-demo.mjs",
  "demo/books.js",
  "demo/api.js",
  "demo/main.js",
  "demo/demo.css",
  "demo/seed.js",
  "Dockerfile",
  "docker-compose.yml",
  ".env.example",
  "README.md",
  ".github/workflows/release.yml",
  ".github/workflows/pages.yml",
  "tests/unit/money.test.js",
  "tests/unit/validation.test.js",
  "tests/unit/export.test.js",
  "tests/helpers/xlsx.js",
  "tests/integration/accounting.test.js",
  "tests/integration/http.test.js",
  "tests/integration/restart.test.js",
  "tests/integration/auth-ledgers.test.js",
  "tests/integration/reports.test.js",
  "tests/e2e/helpers.js",
  "tests/e2e/auth.spec.js",
  "tests/e2e/critical-path.spec.js",
  "tests/e2e/reports.spec.js",
  "tests/e2e/screenshots.spec.js",
  "tests/e2e/xss.spec.js",
  "playwright.config.js",
];

for (const file of requiredFiles) {
  try {
    statSync(path.join(projectDir, file));
    pass(`exists ${file}`);
  } catch {
    fail(`missing ${file}`);
  }
}

const jsFiles = [
  ...walk(path.join(projectDir, "public", "js")),
  ...walk(path.join(projectDir, "demo")).filter((file) => file.endsWith(".js")),
  ...walk(path.join(projectDir, "server")),
  ...walk(path.join(projectDir, "tests")),
  ...walk(path.join(projectDir, "scripts")).filter((file) => file.endsWith(".mjs")),
];
for (const file of jsFiles) {
  const relative = path.relative(projectDir, file);
  const source = readFileSync(file, "utf8");
  const result = spawnSync(process.execPath, ["--input-type=module", "--check"], {
    input: source,
    encoding: "utf8",
  });
  if (result.status === 0) pass(`syntax ${relative}`);
  else fail(`syntax ${relative}\n${result.stderr}`);

  if (
    relative.startsWith("public") &&
    /\b(localStorage|sessionStorage|indexedDB|document\.cookie)\b/.test(source)
  ) {
    fail(`browser storage reference in ${relative}`);
  }

  const imports = [...source.matchAll(/from\s+["']([^"']+)["']/g)].map((match) => match[1]);
  for (const specifier of imports) {
    if (!specifier.startsWith(".")) continue;
    const resolved = path.resolve(path.dirname(file), specifier);
    try {
      statSync(resolved);
    } catch {
      fail(`unresolved import ${specifier} in ${relative}`);
    }
  }
}
pass(`checked ${jsFiles.length} JavaScript modules`);

// ---------------------------------------------------------------------------
// Stage 1 mock data invariants: hundreds-series COA codes and balanced entries.
// ---------------------------------------------------------------------------
const accountIds = new Set(MOCK_ACCOUNTS.map((account) => account.id));
const codes = MOCK_ACCOUNTS.map((account) => account.code);

if (codes.every((code) => /^\d{3}$/.test(code))) {
  pass(`account codes use the hundreds series (${codes.join(", ")})`);
} else {
  fail(`account codes are not all three-digit hundreds-series codes: ${codes.join(", ")}`);
}

if (new Set(codes.map((code) => code.toLowerCase())).size === codes.length) {
  pass("account codes are unique");
} else {
  fail("account codes contain duplicates");
}

const missingDefaultAccounts = Object.values(SOURCE_TYPES)
  .flatMap((source) => source.defaultLines.map((line) => line.accountCode))
  .filter((code) => !getAccountByCode(MOCK_ACCOUNTS, code));

if (missingDefaultAccounts.length === 0) {
  pass("every source-type default line resolves to an account");
} else {
  fail(`unresolved source-type default codes: ${missingDefaultAccounts.join(", ")}`);
}

const orphanLines = MOCK_ENTRIES.flatMap((entry) => entry.lines || []).filter(
  (line) => !accountIds.has(line.accountId),
);

if (orphanLines.length === 0) pass("every mock journal line references an account");
else fail(`${orphanLines.length} mock journal line(s) reference a missing account`);

const unbalanced = postedEntries(MOCK_ENTRIES).filter((entry) => {
  const debit = entryTotalDebit(entry);
  const credit = entryTotalCredit(entry);
  return debit <= 0 || debit !== credit;
});

if (unbalanced.length === 0) pass(`all ${postedEntries(MOCK_ENTRIES).length} posted entries balance`);
else fail(`unbalanced posted entries: ${unbalanced.map((entry) => entry.entryNo).join(", ")}`);

const trialRows = buildTrialBalance(MOCK_ACCOUNTS, MOCK_ENTRIES, { includeZero: true });
const trialTotals = trialBalanceTotals(trialRows);
if (trialTotals.debit === trialTotals.credit) {
  pass(`trial balance agrees at ${trialTotals.debit} cents`);
} else {
  fail(`trial balance is out by ${trialTotals.debit - trialTotals.credit} cents`);
}

const totals = categoryTotals(MOCK_ACCOUNTS, MOCK_ENTRIES);
if (totals.equationDifference === 0) {
  pass("accounting equation balances in the mock data");
} else {
  fail(`accounting equation is out by ${totals.equationDifference} cents`);
}

const html = readFileSync(path.join(projectDir, "public", "index.html"), "utf8");
if (/<script[^>]+type="module"[^>]+src="\/js\/app\.js"/.test(html)) pass("index.html loads app module");
else fail("index.html does not load /js/app.js as a module");
if (/<a[^>]+href="#main-content"/.test(html)) pass("skip link present");
else fail("skip link missing");
if (/(src|href)="https?:\/\//.test(html)) fail("index.html references an external asset");
else pass("no external assets in index.html");
if (/\son[a-z]+\s*=/i.test(html)) fail("inline event handler in index.html");
else pass("no inline event handlers in index.html");

for (const cssFile of ["public/css/tokens.css", "public/css/app.css"]) {
  const css = readFileSync(path.join(projectDir, cssFile), "utf8");
  const opens = (css.match(/\{/g) || []).length;
  const closes = (css.match(/\}/g) || []).length;
  if (opens === closes) pass(`balanced braces ${cssFile} (${opens})`);
  else fail(`unbalanced braces ${cssFile}: ${opens} open, ${closes} close`);
}

// ---------------------------------------------------------------------------
// Stage 2 schema, service, API, and security checks.
// ---------------------------------------------------------------------------
const readProject = (file) => readFileSync(path.join(projectDir, file), "utf8");
const serverSources = walk(path.join(projectDir, "server")).map((file) => ({
  relative: path.relative(projectDir, file),
  source: readFileSync(file, "utf8"),
}));

const coreSql = readProject("migrations/001_core.sql");
const seedSql = readProject("migrations/002_seed_accounts.sql");
const accountRangeSql = readProject("migrations/003_account_code_ranges.sql");
const sequentialSeedSql = readProject("migrations/004_sequential_seed_codes.sql");
const authSql = readProject("migrations/005_local_auth_multi_ledger.sql");
const starterChartSql = readProject("migrations/006_starter_chart.sql");
const cashFlowSql = readProject("migrations/007_cash_flow_classes.sql");

// ---------------------------------------------------------------------------
// Starter Chart of Accounts: the same chart seeds new ledgers and upgrades the
// seeded ledger that migration 006 replaces while it still has no entries.
// ---------------------------------------------------------------------------
const starterRanges = {
  ASSET: [100, 199],
  LIABILITY: [200, 299],
  EQUITY: [300, 399],
  REVENUE: [400, 499],
  EXPENSE: [500, 599],
};

if (DEFAULT_ACCOUNTS.length === 17) {
  pass("starter chart carries 17 accounts");
} else {
  fail(`starter chart carries ${DEFAULT_ACCOUNTS.length} accounts, expected 17`);
}

const starterOutOfRange = DEFAULT_ACCOUNTS.filter((account) => {
  const range = starterRanges[account.category];
  const value = Number(account.code);
  return !range || !/^\d{3}$/.test(account.code) || value < range[0] || value > range[1];
});
if (starterOutOfRange.length === 0) {
  pass("every starter account sits inside its category code range");
} else {
  fail(`starter accounts outside their category range: ${starterOutOfRange.map((a) => a.code).join(", ")}`);
}

const starterCodes = DEFAULT_ACCOUNTS.map((account) => account.code);
if (new Set(starterCodes).size === starterCodes.length) {
  pass("starter account codes are unique");
} else {
  fail("starter account codes contain duplicates");
}

const contraAccount = DEFAULT_ACCOUNTS.find((account) => account.code === "104");
if (contraAccount && contraAccount.category === "ASSET" && /contra asset/i.test(contraAccount.description)) {
  pass("accumulated depreciation is documented as a contra asset");
} else {
  fail("account 104 must be an ASSET whose description calls it a contra asset");
}

const chartSqlRows = [
  ...starterChartSql.matchAll(/\('(\d{3})', '((?:[^']|'')*)', '([A-Z]+)', '((?:[^']|'')*)'\)/g),
].map((match) => ({
  code: match[1],
  name: match[2].replaceAll("''", "'"),
  category: match[3],
  description: match[4].replaceAll("''", "'"),
}));

const chartDrift = DEFAULT_ACCOUNTS.filter((account) => {
  const row = chartSqlRows.find((item) => item.code === account.code);
  return (
    !row ||
    row.name !== account.name ||
    row.category !== account.category ||
    row.description !== account.description
  );
});
if (chartSqlRows.length === DEFAULT_ACCOUNTS.length && chartDrift.length === 0) {
  pass("migration 006 and the starter chart agree on every account");
} else {
  fail(
    `migration 006 drifted from the starter chart: ${
      chartDrift.map((account) => account.code).join(", ") || "row count differs"
    }`,
  );
}

if (
  /DELETE FROM accounts[\s\S]*ledger_id = 'ledger-default'/.test(starterChartSql) &&
  /NOT EXISTS \(\s*SELECT 1 FROM journal_entries WHERE ledger_id = 'ledger-default'\s*\)/.test(
    starterChartSql,
  )
) {
  pass("migration 006 replaces the seeded chart only while that ledger has no entries");
} else {
  fail("migration 006 must guard the replacement on the seeded ledger having no entries");
}

// ---------------------------------------------------------------------------
// Cash-flow classification: every account carries one class, and the starter
// chart follows the owner's rule (equipment/supplies investing, equity/loans
// financing, depreciation non-cash).
// ---------------------------------------------------------------------------
const cashFlowClasses = ["CASH", "OPERATING", "INVESTING", "FINANCING", "NON_CASH"];
const invalidCashFlowClasses = DEFAULT_ACCOUNTS.filter(
  (account) => !cashFlowClasses.includes(account.cashFlowClass),
);
if (invalidCashFlowClasses.length === 0) {
  pass("every starter account has a valid cash-flow class");
} else {
  fail(
    `invalid cash-flow classes: ${invalidCashFlowClasses
      .map((account) => `${account.code}=${account.cashFlowClass}`)
      .join(", ")}`,
  );
}

const expectedCashFlowClasses = {
  100: "CASH",
  102: "INVESTING",
  103: "INVESTING",
  104: "NON_CASH",
  201: "FINANCING",
  300: "FINANCING",
  301: "FINANCING",
};
const cashFlowDrift = DEFAULT_ACCOUNTS.filter((account) => {
  const expected = expectedCashFlowClasses[account.code] || "OPERATING";
  return account.cashFlowClass !== expected;
});
if (cashFlowDrift.length === 0) {
  pass("starter chart classifies cash, investing, non-cash, and financing accounts");
} else {
  fail(
    `starter cash-flow classes drifted: ${cashFlowDrift
      .map((account) => `${account.code}=${account.cashFlowClass}`)
      .join(", ")}`,
  );
}

if (
  /ADD COLUMN cash_flow_class TEXT NOT NULL DEFAULT 'OPERATING'/.test(cashFlowSql) &&
  /CHECK \(cash_flow_class IN \('CASH', 'OPERATING', 'INVESTING', 'FINANCING', 'NON_CASH'\)\)/.test(
    cashFlowSql,
  ) &&
  /SET cash_flow_class = 'CASH'/.test(cashFlowSql) &&
  /SET cash_flow_class = 'INVESTING'/.test(cashFlowSql) &&
  /SET cash_flow_class = 'NON_CASH'/.test(cashFlowSql) &&
  /SET cash_flow_class = 'FINANCING'/.test(cashFlowSql)
) {
  pass("migration 007 adds a constrained cash-flow class and classifies the starter chart");
} else {
  fail("migration 007 is missing the cash-flow column, constraint, or starter classifications");
}
const connectionSource = readProject("server/db/connection.js");
const securitySource = readProject("server/middleware/security.js");
const authMiddleware = readProject("server/middleware/auth.js");
const authService = readProject("server/services/auth.js");
const reportsService = readProject("server/services/reports.js");
const reportsRoute = readProject("server/routes/reports.js");
const indexSource = readProject("server/index.js");
const dockerfile = readProject("Dockerfile");
const compose = readProject("docker-compose.yml");
const clientState = readProject("public/js/state.js");
const clientApi = readProject("public/js/api.js");
const packageJson = JSON.parse(readProject("package.json"));
const ignore = readProject(".gitignore");

const triggerCount = (coreSql.match(/CREATE TRIGGER/gi) || []).length;
if (triggerCount >= 8) pass(`schema defines ${triggerCount} immutability/posting triggers`);
else fail(`schema defines only ${triggerCount} triggers`);

if (/\bREAL\b/i.test(coreSql)) fail("schema contains a REAL column or value");
else pass("schema contains no REAL money type");

if (
  /debit_cents\s+INTEGER/.test(coreSql) &&
  /credit_cents\s+INTEGER/.test(coreSql) &&
  /typeof\(debit_cents\)\s*=\s*'integer'/.test(coreSql) &&
  /typeof\(credit_cents\)\s*=\s*'integer'/.test(coreSql)
) {
  pass("journal money columns are integer cents with type checks");
} else {
  fail("journal money columns are not guarded integer cents");
}

if (
  /CREATE UNIQUE INDEX idx_entries_client_request/.test(coreSql) &&
  /CREATE UNIQUE INDEX idx_entries_reversal_of/.test(coreSql)
) {
  pass("client request IDs and reversal targets are unique");
} else {
  fail("missing unique request/reversal indexes");
}

if (
  /posted entry is immutable/.test(coreSql) &&
  /posting requires balanced debits and credits/.test(coreSql) &&
  /invalid reversal target/.test(coreSql)
) {
  pass("database triggers enforce immutability, balance, and reversal integrity");
} else {
  fail("database trigger invariants are incomplete");
}

if (
  /accounts_code_range_insert/.test(accountRangeSql) &&
  /accounts_code_range_update/.test(accountRangeSql) &&
  /outside its category hundred series/.test(accountRangeSql)
) {
  pass("database triggers enforce category account-code ranges");
} else {
  fail("account-code range triggers are incomplete");
}

const seedCodes = ["100", "101", "102", "103", "200", "201", "300", "400", "500", "501"];
const finalSeedSql = `${seedSql}\n${sequentialSeedSql}`;
const missingSeedCodes = seedCodes.filter(
  (code) => !new RegExp(`'${code}'`).test(finalSeedSql),
);
if (missingSeedCodes.length === 0) {
  pass("seed migrations contain the per-category sequential codes");
} else {
  fail(`seed migrations are missing codes: ${missingSeedCodes.join(", ")}`);
}

if (
  /BEGIN IMMEDIATE/.test(connectionSource) &&
  /PRAGMA foreign_keys = ON/.test(connectionSource) &&
  /PRAGMA journal_mode = WAL/.test(connectionSource) &&
  /busy_timeout/.test(connectionSource) &&
  /chmodSync\(filePath, 0o600\)/.test(connectionSource)
) {
  pass("connection uses WAL, foreign keys, busy timeout, immediate transactions, and 0600 permissions");
} else {
  fail("connection pragmas or database permissions are incomplete");
}

if (
  /Content-Security-Policy/.test(securitySource) &&
  /script-src 'self'/.test(securitySource) &&
  /frame-ancestors 'none'/.test(securitySource) &&
  /parsed\.host !== host/.test(securitySource) &&
  /Cross-origin mutations are not allowed/.test(securitySource) &&
  /Send mutations as JSON/.test(securitySource)
) {
  pass("security middleware sets CSP/frame headers and checks origin/content type");
} else {
  fail("security middleware is missing a header or origin/content-type check");
}

if (
  /process\.env\.HOST \|\| "127\.0\.0\.1"/.test(indexSource) &&
  /Refusing to start/.test(indexSource) &&
  /ACCOUNTING_DB_PATH/.test(indexSource)
) {
  pass("server defaults to loopback and refuses non-loopback binding");
} else {
  fail("server binding or database path configuration is unsafe");
}

const unsafeSqlConstruction = serverSources.filter(({ source }) =>
  /db\.(?:exec|prepare)\(\s*`[^`]*\$\{/s.test(source),
);
if (unsafeSqlConstruction.length === 0) pass("no interpolated SQL in db.exec/db.prepare calls");
else fail(`interpolated SQL in ${unsafeSqlConstruction.map((item) => item.relative).join(", ")}`);

const dynamicCode = [...serverSources, { relative: "public/js", source: clientState + clientApi }].filter(
  ({ source }) => /\beval\s*\(|new\s+Function\s*\(/.test(source),
);
if (dynamicCode.length === 0) pass("no eval or new Function in server/client code");
else fail(`dynamic code in ${dynamicCode.map((item) => item.relative).join(", ")}`);

const routeSource = serverSources.map((item) => item.source).join("\n");
const routeRequirements = [
  "/bootstrap",
  "/accounts",
  "/entries",
  "/dashboard",
  "/:id/post",
  "/:id/reverse",
];
const missingRoutes = routeRequirements.filter((route) => !routeSource.includes(route));
if (missingRoutes.length === 0) pass("all planned API routes are registered");
else fail(`missing API routes: ${missingRoutes.join(", ")}`);

if (
  clientState.includes("api.bootstrap") &&
  !clientState.includes("cloneMockData") &&
  clientApi.includes("/api/")
) {
  pass("client state is API-backed and no longer clones mock data");
} else {
  fail("client state still uses mock data or does not call the API");
}

const scripts = packageJson.scripts || {};
if (["dev", "start", "check", "test", "test:e2e"].every((name) => scripts[name])) {
  pass("package scripts expose dev, start, check, unit/integration, and e2e commands");
} else {
  fail("package scripts are incomplete");
}

if (/^data\/$/m.test(ignore) && /node_modules\//.test(ignore)) {
  pass(".gitignore excludes the local database directory and node_modules");
} else {
  fail(".gitignore does not exclude data/ and node_modules/");
}

if (/^\.env$/m.test(ignore) && /!\.env\.example/m.test(ignore) && /\*\.sqlite/m.test(ignore)) {
  pass(".gitignore excludes environment files and stray SQLite files while keeping .env.example");
} else {
  fail(".gitignore does not exclude environment files or stray SQLite files");
}

// ---------------------------------------------------------------------------
// Auth, multi-ledger, reports, and distribution checks.
// ---------------------------------------------------------------------------
const authTriggerCount = (authSql.match(/CREATE TRIGGER/gi) || []).length;
if (
  /CREATE TABLE users/.test(authSql) &&
  /CREATE TABLE ledgers/.test(authSql) &&
  /CREATE TABLE sessions/.test(authSql) &&
  /idx_accounts_ledger_code_unique/.test(authSql) &&
  /ADD COLUMN ledger_id/.test(authSql) &&
  /trg_single_local_user/.test(authSql) &&
  /trg_lines_account_same_ledger_insert/.test(authSql) &&
  /trg_reversal_links_same_ledger/.test(authSql) &&
  authTriggerCount >= 6
) {
  pass("migration 005 adds local users, sessions, ledgers, ledger scoping, and isolation triggers");
} else {
  fail("migration 005 is missing auth, ledger scoping, or isolation triggers");
}

if (
  /scrypt/.test(authService) &&
  /timingSafeEqual/.test(authService) &&
  /SESSION_IDLE_MS/.test(authService) &&
  /SESSION_ABSOLUTE_MS/.test(authService) &&
  /MAX_FAILED_ATTEMPTS/.test(authService) &&
  /DELETE FROM sessions WHERE user_id/.test(authService)
) {
  pass("auth service uses scrypt, constant-time comparison, session limits, lockout, and session revocation");
} else {
  fail("auth service is missing a hashing, session, or lockout safeguard");
}

if (
  /HttpOnly/.test(authMiddleware) &&
  /SameSite=Strict/.test(authMiddleware) &&
  /requireCsrf/.test(authMiddleware) &&
  /AUTH_REQUIRED/.test(authMiddleware)
) {
  pass("session cookie and CSRF middleware protect authenticated mutations");
} else {
  fail("session cookie or CSRF middleware is incomplete");
}

if (
  /getIncomeStatement/.test(reportsService) &&
  /getBalanceSheet/.test(reportsService) &&
  /source_type <> 'ADJUSTMENT'/.test(reportsService) &&
  /accumulatedEarningsCents/.test(reportsService) &&
  /trial-balance/.test(reportsRoute) &&
  /income-statement/.test(reportsRoute) &&
  /balance-sheet/.test(reportsRoute)
) {
  pass("reports service and routes implement adjusted/unadjusted trial balance, income statement, and balance sheet");
} else {
  fail("reports service or routes are incomplete");
}

const validationSource = readProject("server/lib/validation.js");
const accountsService = readProject("server/services/accounts.js");
if (
  /CASH_FLOW_CLASSES/.test(validationSource) &&
  /defaultCashFlowClass/.test(validationSource) &&
  /EQUITY" \? "FINANCING" : "OPERATING"/.test(validationSource) &&
  /Only asset accounts can be marked as cash accounts/.test(validationSource) &&
  /cash_flow_class/.test(accountsService) &&
  /input\.cashFlowClass/.test(accountsService)
) {
  pass("account validation and persistence carry the cash-flow class, defaulting equity to financing");
} else {
  fail("cash-flow class validation or account persistence is incomplete");
}

if (
  /getOwnerEquity/.test(reportsService) &&
  /getCashFlows/.test(reportsService) &&
  /postedFilter/.test(reportsService) &&
  /periodLines/.test(reportsService) &&
  /cash_flow_class === "CASH"/.test(reportsService) &&
  /reconciled: differenceCents === 0/.test(reportsService) &&
  /owner-equity/.test(reportsRoute) &&
  /cash-flows/.test(reportsRoute) &&
  /getOwnerEquity/.test(reportsRoute) &&
  /getCashFlows/.test(reportsRoute)
) {
  pass("reports service and routes implement owner's equity and reconciled cash flows");
} else {
  fail("owner's equity or cash-flow reports are incomplete");
}

if (
  /ownerEquity: \(params\) => request\(`\/api\/reports\/owner-equity/.test(clientApi) &&
  /cashFlows: \(params\) => request\(`\/api\/reports\/cash-flows/.test(clientApi)
) {
  pass("client API exposes the owner's equity and cash-flow endpoints");
} else {
  fail("client API is missing the owner's equity or cash-flow endpoint");
}

const reportsView = readProject("public/js/views/reports.js");
const reportTabLabels = ["SOCI", "SOE", "SOFP", "SOCF", "TB"];
const missingTabLabels = reportTabLabels.filter(
  (label) => !reportsView.includes(`label: "${label}"`),
);
const missingStatementNames = [
  "Statement of Comprehensive Income",
  "Statement of Owner's Equity",
  "Statement of Financial Position",
  "Statement of Cash Flows",
].filter((name) => !reportsView.includes(name));
if (
  missingTabLabels.length === 0 &&
  missingStatementNames.length === 0 &&
  /data-tooltip=/.test(reportsView) &&
  /aria-label=/.test(reportsView) &&
  /report-owner-equity/.test(reportsView) &&
  /report-financial-position/.test(reportsView) &&
  /report-cash-flows/.test(reportsView) &&
  /report-net-change/.test(reportsView) &&
  /report-ending-cash/.test(reportsView)
) {
  pass("reports view renders SOCI, SOE, SOFP, SOCF tabs with abbreviations and full-name tooltips");
} else {
  fail(
    `reports view is missing statement tabs or tooltips (labels: ${missingTabLabels.join(", ") || "ok"}; names: ${
      missingStatementNames.join(", ") || "ok"
    })`,
  );
}

const appCss = readProject("public/css/app.css");
if (
  /@media print/.test(appCss) &&
  /\.print-only/.test(appCss) &&
  /\.print-letterhead/.test(appCss) &&
  /body\.is-print-all #print-all/.test(appCss) &&
  /\.report-tab\[data-tooltip\]:hover::after/.test(appCss) &&
  /\.report-tab\[data-tooltip\]:focus-visible::after/.test(appCss) &&
  /\.pdf-preview-sheet/.test(appCss)
) {
  pass("print/PDF CSS, tab tooltips, and the simulated preview layout are present");
} else {
  fail("print/PDF CSS or tab tooltip styles are incomplete");
}

if (
  /openPdfPreview/.test(reportsView) &&
  /Simulated preview/.test(reportsView) &&
  /No PDF file is created or downloaded/.test(reportsView) &&
  /isDemoMode/.test(reportsView) &&
  /window\.print\(\)/.test(reportsView)
) {
  pass("reports view uses browser print in the live app and a simulated PDF preview in the demo");
} else {
  fail("reports view does not separate live printing from the demo PDF preview");
}

const xlsxWriter = readProject("public/js/xlsx.js");
const ledgerExport = readProject("public/js/ledger-export.js");
const downloadHelper = readProject("public/js/download.js");
const demoEntry = readProject("demo/main.js");
const exportSheetNames = [
  "Summary",
  "Chart of Accounts",
  "Business Transactions",
  "General Journal",
  "Adjustments",
  "Trial Balance",
  "SOCI",
  "SOE",
  "SOFP",
  "SOCF",
];
const spreadsheetDependencies = Object.keys({
  ...(packageJson.dependencies || {}),
  ...(packageJson.devDependencies || {}),
}).filter((name) => /xlsx|excel|sheet/i.test(name));
if (
  /export function buildXlsx/.test(xlsxWriter) &&
  /inlineStr/.test(xlsxWriter) &&
  !/<f[\s>]/.test(xlsxWriter) &&
  /export function buildLedgerWorkbook/.test(ledgerExport) &&
  exportSheetNames.every((name) => ledgerExport.includes(`name: "${name}"`)) &&
  /Current active ledger only/.test(ledgerExport) &&
  /Include drafts/.test(ledgerExport) &&
  /data-export-xlsx/.test(reportsView) &&
  /buildLedgerWorkbook/.test(reportsView) &&
  /downloadBytes/.test(reportsView) &&
  /URL\.createObjectURL/.test(downloadHelper) &&
  /\.xlsx export downloads a real workbook/.test(demoEntry) &&
  spreadsheetDependencies.length === 0
) {
  pass("reports exports the active ledger to a real .xlsx workbook with all ten sections");
} else {
  fail("the .xlsx export wiring, tabs, formula-safe writer, or dependency check is incomplete");
}

const reportsIntegration = readProject("tests/integration/reports.test.js");
const reportsE2e = readProject("tests/e2e/reports.spec.js");
if (
  /getOwnerEquity/.test(reportsIntegration) &&
  /getCashFlows/.test(reportsIntegration) &&
  /transfers between cash accounts/.test(reportsIntegration) &&
  /owner-equity/.test(reportsE2e) &&
  /cash-flows/.test(reportsE2e) &&
  /report-financial-position/.test(reportsE2e) &&
  /emulateMedia\(\{ media: "print" \}\)/.test(reportsE2e) &&
  /page\.pdf\(/.test(reportsE2e) &&
  /waitForEvent\("download"\)/.test(reportsE2e) &&
  /workbookSheetNames/.test(reportsE2e) &&
  /formula-safe/.test(reportsE2e)
) {
  pass("integration and E2E tests cover the statements, reconciliation, print/PDF, and .xlsx export");
} else {
  fail("statement integration, E2E, or export coverage is incomplete");
}

const transactionsView = readProject("public/js/views/transactions.js");
const journalView = readProject("public/js/views/journal.js");
const adjustmentsView = readProject("public/js/views/adjustments.js");
const entryForm = readProject("public/js/components/entry-form.js");
const demoMode = readProject("public/js/demo-mode.js");
const demoApiSource = readProject("demo/api.js");
if (
  /data-edit-entry/.test(transactionsView) &&
  /data-edit-entry/.test(journalView) &&
  /data-edit-entry/.test(adjustmentsView) &&
  /entry\.status === "DRAFT"/.test(transactionsView) &&
  /entry\.status === "DRAFT"/.test(journalView) &&
  /entry\.status === "DRAFT"/.test(adjustmentsView) &&
  /isDemoMode\(\)/.test(transactionsView) &&
  /isDemoMode\(\)/.test(journalView) &&
  /isDemoMode\(\)/.test(adjustmentsView) &&
  /Posted entries are immutable/.test(entryForm) &&
  /window\.__LEDGERLINE_DEMO__/.test(demoMode) &&
  /forPost: existing\.status === "POSTED"/.test(demoApiSource)
) {
  pass("live Edit actions stay draft-only while the demo alone allows posted-entry edits");
} else {
  fail("draft-only live Edit actions, the posted-entry editor guard, or the demo-only edit override is incomplete");
}

if (
  /\.ledger-switcher-select\s*\{[\s\S]*?background-color:\s*#0f2b21/.test(appCss) &&
  /\.ledger-switcher-select\s*\{[\s\S]*?color:\s*#f8f2e6/.test(appCss) &&
  /\.ledger-switcher-new\s*\{[\s\S]*?color:\s*rgba\(246, 241, 230/.test(appCss) &&
  /data-ledger-switcher/.test(readProject("public/js/components/nav.js"))
) {
  pass("sidebar ledger controls use the dark sidebar surface with light, readable text");
} else {
  fail("sidebar ledger controls still use an off-palette surface or unreadable text");
}

if (
  /node:24/.test(dockerfile) &&
  /USER node/.test(dockerfile) &&
  /LEDGERLINE_CONTAINER/.test(dockerfile) &&
  /127\.0\.0\.1/.test(compose) &&
  /ledgerline-data/.test(compose)
) {
  pass("Docker packaging pins Node 24, drops to the node user, and publishes on host loopback only");
} else {
  fail("Docker packaging is missing a Node version, non-root user, or loopback port binding");
}

if (
  clientState.includes("api.bootstrap") &&
  readProject("public/js/router.js").includes("renderReports") &&
  readProject("public/js/router.js").includes("renderLogin") &&
  readProject("public/js/views/auth.js").includes("data-claim-form")
) {
  pass("client renders the local sign-in/claim screens and the reports view");
} else {
  fail("client auth screens or reports view are not wired into the router");
}

if (scripts["auth:reset-password"]) {
  pass("package scripts expose the offline password reset command");
} else {
  fail("package scripts are missing auth:reset-password");
}

// ---------------------------------------------------------------------------
// GitHub Pages demo: generated books, no browser storage, shared validation.
// ---------------------------------------------------------------------------
const demoSeed = (await import("../demo/seed.js")).seed;
const demoApi = readProject("demo/api.js");
const demoMain = readProject("demo/main.js");
const buildDemo = readProject("scripts/build-demo.mjs");
const pagesWorkflow = readProject(".github/workflows/pages.yml");

if (demoSeed.profile.name === "AAA Computer Services") {
  pass("demo profile is AAA Computer Services");
} else {
  fail(`demo profile is ${demoSeed.profile.name}, expected AAA Computer Services`);
}

if (demoSeed.entries.length >= 8 && demoSeed.ledgers.length >= 2 && demoSeed.accounts.length >= 10) {
  pass(
    `demo seed carries ${demoSeed.entries.length} entries, ${demoSeed.ledgers.length} ledgers, and ${demoSeed.accounts.length} accounts`,
  );
} else {
  fail("demo seed is too small to demonstrate the app; rerun npm run demo:build");
}

if (demoSeed.accounts.every((account) => cashFlowClasses.includes(account.cashFlowClass))) {
  pass("every demo account carries a valid cash-flow class");
} else {
  fail("demo seed has an account without a valid cash-flow class; rerun npm run demo:build");
}

if (
  /cashFlowClass/.test(demoApi) &&
  /getOwnerEquity/.test(demoApi) &&
  /getCashFlows/.test(demoApi) &&
  /owner-equity/.test(demoApi) &&
  /cash-flows/.test(demoApi)
) {
  pass("demo engine mirrors the cash-flow class and the owner's equity/cash-flow routes");
} else {
  fail("demo engine is missing the new reports or cash-flow classification");
}

if (
  /__LEDGERLINE_DEMO__ = true/.test(demoMain) &&
  /focusDemoReports/.test(demoMain) &&
  /setReportFilter/.test(demoMain)
) {
  pass("demo marks itself as simulated and points the reports at the sample period");
} else {
  fail("demo mode flag or sample-period defaults are missing");
}

const unbalancedSeed = demoSeed.entries.filter(
  (entry) =>
    entry.status === "POSTED" &&
    (entryTotalDebit(entry) !== entryTotalCredit(entry) || entryTotalDebit(entry) === 0),
);
if (unbalancedSeed.length === 0) {
  pass("every posted demo entry is balanced");
} else {
  fail(`unbalanced posted demo entries: ${unbalancedSeed.map((entry) => entry.entryNo).join(", ")}`);
}

if (demoSeed.entries.every((entry) => entry.date.startsWith("2023-12"))) {
  pass("demo sample transactions are the December 2023 set");
} else {
  fail("demo seed contains entries outside the December 2023 sample set");
}

if (/\bfunction postEntry\b/.test(demoApi) && /\bfunction reverseEntry\b/.test(demoApi)) {
  pass("demo engine can post drafts and create reversals");
} else {
  fail("demo engine is missing the posting or reversal path");
}

if (demoApi.includes('"../server/lib/validation.js"') && buildDemo.includes('"validation.js"')) {
  pass("demo posting rules import the server's own validation module");
} else {
  fail("demo api must import ../server/lib/validation.js so posting rules cannot drift");
}

const demoStorageHits = [demoApi, demoMain].filter((source) =>
  /\b(localStorage|sessionStorage|indexedDB|document\.cookie)\b/.test(source),
);
if (demoStorageHits.length === 0) {
  pass("demo keeps state in memory only (no browser storage APIs)");
} else {
  fail("demo references browser storage; the demo must reset on reload");
}

if (
  /scripts\/build-demo\.mjs/.test(pagesWorkflow) &&
  /HEAD:gh-pages/.test(pagesWorkflow) &&
  /path:\s*docs|cd docs/.test(pagesWorkflow)
) {
  pass("Pages workflow builds the demo and publishes docs/ to the gh-pages branch");
} else {
  fail("Pages workflow does not build scripts/build-demo.mjs or publish docs/ to gh-pages");
}

if (scripts["demo:build"]) {
  pass("package scripts expose demo:build");
} else {
  fail("package scripts are missing demo:build");
}

console.log("Ledgerline local accounting app static, schema, and data checks");
console.log("-------------------------------------------------");
for (const message of passes) console.log(`PASS  ${message}`);
if (failures.length > 0) {
  console.log("");
  for (const message of failures) console.log(`FAIL  ${message}`);
  console.log(`\n${failures.length} check(s) failed.`);
  process.exitCode = 1;
} else {
  console.log(`\nAll ${passes.length} checks passed.`);
}
