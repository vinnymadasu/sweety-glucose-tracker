import { Router } from 'express';
import { config } from '../config.js';
import { todayIn, isValidIsoDate } from '../lib/dates.js';
import { HttpError, validationError } from '../lib/errors.js';
import { requireAuth } from '../auth/middleware.js';
import { MAX_READINGS_PER_DAY } from './slots.js';
import { MESSAGES, validateReading } from './validation.js';
import * as readings from './repository.js';

export const readingsRouter = Router();
readingsRouter.use(requireAuth);

const UNIQUE_VIOLATION = '23505';

function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(404, 'Reading not found.');
  return id;
}

function parseReading(body) {
  const { errors, reading } = validateReading(body ?? {}, { today: todayIn(config.timezone) });
  if (errors) throw validationError(errors);
  return reading;
}

/**
 * Rules that depend on the user's other readings that day. The 4-a-day rule is checked first:
 * with four slots, a fifth reading always repeats a slot, and "only 4 per day" is the clearer message.
 */
async function checkDayRules(userId, reading, excludeId = null) {
  const sameDay = await readings.findForDay(userId, reading.date, excludeId);
  if (sameDay.length >= MAX_READINGS_PER_DAY) {
    throw new HttpError(409, MESSAGES.maxPerDay, { date: MESSAGES.maxPerDay });
  }
  if (sameDay.some((existing) => existing.slot === reading.slot)) {
    const message = MESSAGES.duplicateSlot(reading.slot);
    throw new HttpError(409, message, { slot: message });
  }
}

/** The UNIQUE (user, date, slot) constraint is the safety net when two requests race. */
function duplicateSlotError(error, reading) {
  if (error.code === UNIQUE_VIOLATION) {
    const message = MESSAGES.duplicateSlot(reading.slot);
    return new HttpError(409, message, { slot: message });
  }
  return error;
}

function parsePositiveInt(raw, fallback, { name, max }) {
  if (raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || (max && n > max)) {
    throw validationError({ [name]: `${name} must be a whole number from 1${max ? ` to ${max}` : ''}.` });
  }
  return n;
}

// GET /api/readings?page=1&limit=20&from=YYYY-MM-DD&to=YYYY-MM-DD
readingsRouter.get('/', async (req, res) => {
  const page = parsePositiveInt(req.query.page, 1, { name: 'page' });
  // 200 is enough for a whole month (31 days x 4 readings) in one request, which the chart uses.
  const limit = parsePositiveInt(req.query.limit, 20, { name: 'limit', max: 200 });
  const { from, to } = req.query;
  for (const [name, value] of Object.entries({ from, to })) {
    if (value !== undefined && !isValidIsoDate(value)) throw validationError({ [name]: MESSAGES.dateInvalid });
  }
  res.json(await readings.list(req.user.id, { page, limit, from: from ?? null, to: to ?? null }));
});

readingsRouter.get('/:id', async (req, res) => {
  const reading = await readings.findById(req.user.id, parseId(req.params.id));
  if (!reading) throw new HttpError(404, 'Reading not found.');
  res.json(reading);
});

readingsRouter.post('/', async (req, res) => {
  const reading = parseReading(req.body);
  await checkDayRules(req.user.id, reading);
  try {
    res.status(201).json(await readings.create(req.user.id, reading));
  } catch (error) {
    throw duplicateSlotError(error, reading);
  }
});

readingsRouter.put('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!(await readings.findById(req.user.id, id))) throw new HttpError(404, 'Reading not found.');
  const reading = parseReading(req.body);
  await checkDayRules(req.user.id, reading, id);
  try {
    res.json(await readings.update(req.user.id, id, reading));
  } catch (error) {
    throw duplicateSlotError(error, reading);
  }
});

readingsRouter.delete('/:id', async (req, res) => {
  const removed = await readings.remove(req.user.id, parseId(req.params.id));
  if (!removed) throw new HttpError(404, 'Reading not found.');
  res.status(204).end();
});
