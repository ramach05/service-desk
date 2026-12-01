const LOCALE_TAGS: Record<string, string> = { ru: 'ru-RU', en: 'en-US' };

function tag(locale: string): string {
  return LOCALE_TAGS[locale] ?? locale;
}

/** Absolute date+time in the viewer's locale, e.g. "1 дек. 2026, 20:15". */
export function formatDateTime(iso: string | null, locale: string): string {
  if (!iso) return '—';
  return new Intl.DateTimeFormat(tag(locale), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}

/** Compact date only, used in dense table cells. */
export function formatDate(iso: string | null, locale: string): string {
  if (!iso) return '—';
  return new Intl.DateTimeFormat(tag(locale), { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(iso));
}

/**
 * Signed duration between now and an ISO instant, e.g. "-3h 20m" (late) or
 * "+5h" (remaining). Returns null when the instant is missing.
 */
export function formatDelta(iso: string | null, now: number = Date.now()): string | null {
  if (!iso) return null;
  const diffMs = new Date(iso).getTime() - now;
  const sign = diffMs < 0 ? '-' : '+';
  const minutes = Math.floor(Math.abs(diffMs) / 60_000);
  const hours = Math.floor(minutes / 60);
  const parts =
    hours >= 24
      ? `${Math.floor(hours / 24)}d ${hours % 24}h`
      : hours > 0
        ? `${hours}h ${minutes % 60}m`
        : `${minutes}m`;
  return `${sign}${parts}`;
}

const RELATIVE_STEPS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 31_536_000_000],
  ['month', 2_592_000_000],
  ['day', 86_400_000],
  ['hour', 3_600_000],
  ['minute', 60_000],
];

export function relativeDate(iso: string, locale: string, now: number = Date.now()): string {
  const elapsed = new Date(iso).getTime() - now;
  const formatter = new Intl.RelativeTimeFormat(tag(locale), { numeric: 'auto' });
  for (const [unit, threshold] of RELATIVE_STEPS) {
    if (Math.abs(elapsed) >= threshold) {
      return formatter.format(Math.round(elapsed / threshold), unit);
    }
  }
  return formatter.format(Math.round(elapsed / 1_000), 'second');
}
