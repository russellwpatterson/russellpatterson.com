// Dates are shown as the calendar day written in the post's front matter,
// read in UTC. The site has always shown them this way, and it means a date
// written without a time ("2027-03-01") shows as that same day.
const SITE_TIME_ZONE = 'UTC';

/** "April 1, 2018" */
export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: SITE_TIME_ZONE }).format(date);
}

/** The year and two-digit month a date is shown in, for post addresses. */
export function siteYearMonth(date: Date): { year: string; month: string } {
  const parts = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: '2-digit',
    timeZone: SITE_TIME_ZONE,
  }).formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return { year: part('year'), month: part('month') };
}
