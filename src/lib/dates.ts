// Dates are shown in the site's home time zone, wherever the build runs.
const SITE_TIME_ZONE = 'America/New_York';

/**
 * A date written without a time ("2027-03-01") is parsed as midnight UTC,
 * which is still the previous evening in New York. Treat an exact UTC
 * midnight as "that calendar day" rather than a moment in time.
 */
function zoneFor(date: Date): string {
  const dateOnly = date.getTime() % 86_400_000 === 0;
  return dateOnly ? 'UTC' : SITE_TIME_ZONE;
}

/** "April 1, 2018" */
export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: zoneFor(date) }).format(date);
}

/** The year and two-digit month a date is shown in, for post addresses. */
export function siteYearMonth(date: Date): { year: string; month: string } {
  const parts = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: '2-digit',
    timeZone: zoneFor(date),
  }).formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return { year: part('year'), month: part('month') };
}
