/**
 * Converts a duration like `7d`, `15m`, `12h`, `30s` to whole seconds.
 * Used for cookie lifetimes where milliseconds are not accepted.
 */
export function durationToSeconds(value: string): number {
  const match = /^(\d+)([smhd])$/.exec(value.trim());
  const factors = { s: 1, m: 60, h: 3600, d: 86400 } as const;
  if (!match?.[1] || !(match[2] in factors)) {
    throw new Error(`Invalid duration: ${value}`);
  }
  const unit = match[2] as keyof typeof factors;
  return Number(match[1]) * factors[unit];
}
