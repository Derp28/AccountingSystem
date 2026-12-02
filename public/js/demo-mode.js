/**
 * The public demo intentionally allows editing posted entries so visitors can
 * try the editor without creating a draft first. The shipped app does not set
 * this flag and keeps posted entries immutable.
 */
export function isDemoMode() {
  return typeof window !== "undefined" && Boolean(window.__LEDGERLINE_DEMO__);
}
