// Slots, dates and the client-side copy of the validation rules. The server checks everything
// again; these checks only give instant feedback before a request is sent.

export const SLOTS = [
  { key: 'morning_fasting', label: 'Morning (fasting)' },
  { key: 'after_breakfast', label: 'After breakfast' },
  { key: 'after_lunch', label: 'After lunch' },
  { key: 'after_dinner', label: 'After dinner' },
];

const pad = (n) => String(n).padStart(2, '0');

/** Today's date in the browser's time zone, as YYYY-MM-DD. */
export function todayLocal() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** '2026-10-15' -> '15 Oct 2026' (time-zone safe). */
export function formatDate(iso, { year = true } = {}) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(year && { year: 'numeric' }),
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** '2026-10-01', '2026-10-15' -> '1 Oct – 15 Oct 2026'; a single day -> '15 Oct 2026'. */
export function formatRange(from, to) {
  if (from === to) return formatDate(from);
  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  return `${formatDate(from, { year: !sameYear })} – ${formatDate(to)}`;
}

export const MESSAGES = {
  valueRequired: 'Please enter a glucose value.',
  valueRange: 'Value must be between 40 and 600 mg/dl.',
  valueWhole: 'Value must be a whole number (no decimals).',
  futureDate: 'Date cannot be in the future.',
  dateRequired: 'Please choose a date.',
  slotRequired: 'Please choose a time slot.',
};

/** Returns { field: message } for the rules that can be checked without the server. */
export function validateReadingForm({ date, slot, value }) {
  const errors = {};
  const raw = String(value ?? '').trim();
  if (raw === '') errors.value = MESSAGES.valueRequired;
  else if (!/^-?\d+(\.\d+)?$/.test(raw)) errors.value = MESSAGES.valueRange;
  else if (!Number.isInteger(Number(raw))) errors.value = MESSAGES.valueWhole;
  else if (Number(raw) < 40 || Number(raw) > 600) errors.value = MESSAGES.valueRange;

  if (!date) errors.date = MESSAGES.dateRequired;
  else if (date > todayLocal()) errors.date = MESSAGES.futureDate;

  if (!SLOTS.some((s) => s.key === slot)) errors.slot = MESSAGES.slotRequired;
  return errors;
}
