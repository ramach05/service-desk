const DAY_MS = 86_400_000;

/** Tickets resolved in the last week feed the "resolved recently" count. */
export const RESOLVED_RECENT_WINDOW_DAYS = 7;
/** Mean time to resolution averages over a wider window so sparse resolutions still register. */
export const MEAN_RESOLUTION_WINDOW_DAYS = 30;

/**
 * Inclusive lower bound for a trailing window of `days` ending at `now`.
 * Single source of truth so the dashboard counts and the MTTR average share one definition.
 */
export function windowStart(now: Date, days: number): Date {
  return new Date(now.getTime() - days * DAY_MS);
}
