import { isValidIsoDate } from '../lib/dates.js';
import { SLOT_KEYS, slotLabel } from './slots.js';

export const MIN_VALUE = 40;
export const MAX_VALUE = 600;

// The wording of the first five messages comes from the assignment.
export const MESSAGES = {
  valueRequired: 'Please enter a glucose value.',
  valueRange: `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`,
  valueWhole: 'Value must be a whole number (no decimals).',
  duplicateSlot: (slot) => {
    const label = slotLabel(slot);
    return `You already have ${/^[AEIOU]/i.test(label) ? 'an' : 'a'} ${label} reading for this date.`;
  },
  maxPerDay: 'You can add only 4 readings per day.',
  futureDate: 'Date cannot be in the future.',
  dateRequired: 'Please choose a date.',
  dateInvalid: 'Please enter a valid date (YYYY-MM-DD).',
  slotRequired: 'Please choose a time slot.',
};

/**
 * Checks the fields of a reading. Rules that need the database (one reading per slot per day,
 * at most 4 a day) are checked afterwards in the route, because they depend on other readings.
 *
 * Returns { errors } with one message per invalid field, or { reading } with clean values.
 */
export function validateReading(input, { today }) {
  const errors = {};
  const reading = {};

  // value: required, a whole number, 40-600
  const raw = typeof input?.value === 'string' ? input.value.trim() : input?.value;
  if (raw === undefined || raw === null || raw === '') {
    errors.value = MESSAGES.valueRequired;
  } else {
    const value = Number(raw);
    if (!Number.isFinite(value) || (typeof raw === 'string' && !/^-?\d+(\.\d+)?$/.test(raw))) {
      errors.value = MESSAGES.valueRange;
    } else if (!Number.isInteger(value)) {
      errors.value = MESSAGES.valueWhole;
    } else if (value < MIN_VALUE || value > MAX_VALUE) {
      errors.value = MESSAGES.valueRange;
    } else {
      reading.value = value;
    }
  }

  // date: required, a real date, not after today
  const date = typeof input?.date === 'string' ? input.date.trim() : input?.date;
  if (!date) {
    errors.date = MESSAGES.dateRequired;
  } else if (!isValidIsoDate(date)) {
    errors.date = MESSAGES.dateInvalid;
  } else if (date > today) {
    errors.date = MESSAGES.futureDate;
  } else {
    reading.date = date;
  }

  // slot: one of the four
  if (!SLOT_KEYS.includes(input?.slot)) {
    errors.slot = MESSAGES.slotRequired;
  } else {
    reading.slot = input.slot;
  }

  return Object.keys(errors).length ? { errors } : { reading };
}
