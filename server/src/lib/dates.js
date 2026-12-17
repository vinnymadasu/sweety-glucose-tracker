// Dates travel as 'YYYY-MM-DD' strings everywhere (API, database, UI). Comparing two such strings
// alphabetically compares the dates, and no time zone can shift them by a day.

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const pad = (n) => String(n).padStart(2, '0');

/** True for a real calendar date in 'YYYY-MM-DD' form ('2026-02-30' is false). */
export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/** Today's date in the given IANA time zone, e.g. todayIn('Asia/Kolkata') -> '2026-12-17'. */
export function todayIn(timeZone, now = new Date()) {
  // The en-CA locale formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** Number of days in a month (month is 1-12). */
export function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Daily report: just the selected date. */
export function dailyRange(date) {
  return { from: date, to: date };
}

/** Month-to-date report: the 1st of the selected date's month up to the selected date. */
export function monthToDateRange(date) {
  const [year, month] = date.split('-');
  return { from: `${year}-${month}-01`, to: date };
}

/** Monthly report: the whole calendar month before the selected date's month. */
export function previousMonthRange(date) {
  const [year, month] = date.split('-').map(Number);
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  return {
    from: `${prevYear}-${pad(prevMonth)}-01`,
    to: `${prevYear}-${pad(prevMonth)}-${pad(daysInMonth(prevYear, prevMonth))}`,
  };
}
