import { Router } from 'express';
import { config } from '../config.js';
import { query } from '../db/pool.js';
import { dailyRange, isValidIsoDate, monthToDateRange, previousMonthRange, todayIn } from '../lib/dates.js';
import { validationError } from '../lib/errors.js';
import { requireAuth } from '../auth/middleware.js';
import { MESSAGES } from '../readings/validation.js';
import { SLOT_ORDER_SQL } from '../readings/slots.js';
import { toReading } from '../readings/repository.js';

export const reportsRouter = Router();
reportsRouter.use(requireAuth);

const REPORTS = {
  daily: { title: 'Daily', subtitle: 'The selected date', range: dailyRange },
  'month-to-date': { title: 'Month-to-date', subtitle: 'From the 1st of the month', range: monthToDateRange },
  monthly: { title: 'Monthly', subtitle: 'The whole previous month', range: previousMonthRange },
};

/** The selected date from ?date=YYYY-MM-DD, today (in APP_TIMEZONE) when missing. */
function selectedDate(raw) {
  const today = todayIn(config.timezone);
  if (raw === undefined || raw === '') return today;
  if (!isValidIsoDate(raw)) throw validationError({ date: MESSAGES.dateInvalid });
  if (raw > today) throw validationError({ date: MESSAGES.futureDate });
  return raw;
}

/** Highest, lowest, average (rounded to 1 decimal in SQL) and count for a date range. */
export async function buildReport(userId, type, date) {
  const { title, subtitle, range } = REPORTS[type];
  const { from, to } = range(date);
  const { rows } = await query(
    `SELECT COUNT(*) AS count, MAX(value) AS highest, MIN(value) AS lowest, ROUND(AVG(value)::numeric, 1) AS average
       FROM readings WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, from, to],
  );
  const report = { type, title, subtitle, selectedDate: date, from, to, ...rows[0] };
  if (type === 'daily') {
    const { rows: dayRows } = await query(
      `SELECT id, reading_date, slot, value, created_at, updated_at FROM readings
        WHERE user_id = $1 AND reading_date = $2 ORDER BY ${SLOT_ORDER_SQL}`,
      [userId, date],
    );
    report.readings = dayRows.map(toReading);
  }
  return report;
}

// GET /api/reports?date=  -> all three reports at once (what the Reports page uses)
reportsRouter.get('/', async (req, res) => {
  const date = selectedDate(req.query.date);
  const [daily, monthToDate, monthly] = await Promise.all(
    Object.keys(REPORTS).map((type) => buildReport(req.user.id, type, date)),
  );
  res.json({ date, daily, monthToDate, monthly });
});

// GET /api/reports/daily | /month-to-date | /monthly ?date=
reportsRouter.get('/:type', async (req, res) => {
  if (!REPORTS[req.params.type]) {
    return res.status(404).json({ message: 'Unknown report. Use daily, month-to-date or monthly.' });
  }
  res.json(await buildReport(req.user.id, req.params.type, selectedDate(req.query.date)));
});
