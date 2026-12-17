// Creates (or resets) a demo user with sample readings for last month and this month up to today.
//   npm run seed      ->  log in as demo@sweety.app / sweety123
import bcrypt from 'bcryptjs';
import { config } from '../src/config.js';
import { pool } from '../src/db/pool.js';
import { runMigrations } from '../src/db/migrate.js';
import { daysInMonth, todayIn } from '../src/lib/dates.js';
import { SLOT_KEYS } from '../src/readings/slots.js';

export const DEMO_USER = { name: 'Demo Patient', email: 'demo@sweety.app', password: 'sweety123' };

// Typical ranges per slot (mg/dl), so the charts look like a real diary.
const RANGES = {
  morning_fasting: [86, 132],
  after_breakfast: [128, 205],
  after_lunch: [132, 225],
  after_dinner: [118, 214],
};

// A small seeded random generator, so every run creates the same readings.
function random(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const pad = (n) => String(n).padStart(2, '0');

function sampleReadings(today) {
  const rand = random(20261015);
  const [year, month, day] = today.split('-').map(Number);
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const days = [];
  for (let d = 1; d <= daysInMonth(prevYear, prevMonth); d += 1) days.push(`${prevYear}-${pad(prevMonth)}-${pad(d)}`);
  for (let d = 1; d <= day; d += 1) days.push(`${year}-${pad(month)}-${pad(d)}`);

  const readings = [];
  for (const date of days) {
    // Most days have all four readings; some have two or three. Today keeps two slots free,
    // so the demo can add a reading and show the one-per-slot and four-per-day rules.
    const skip = date === today ? new Set(['after_lunch', 'after_dinner']) : new Set(SLOT_KEYS.filter(() => rand() < 0.12));
    for (const slot of SLOT_KEYS) {
      if (skip.has(slot)) continue;
      const [low, high] = RANGES[slot];
      const spike = rand() < 0.05 ? 70 : 0; // an occasional high reading after a heavy meal
      readings.push({ date, slot, value: Math.round(low + rand() * (high - low)) + (slot === 'morning_fasting' ? 0 : spike) });
    }
  }
  return readings;
}

export async function seed() {
  await runMigrations();
  const today = todayIn(config.timezone);
  const hash = await bcrypt.hash(DEMO_USER.password, 10);
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash
     RETURNING id`,
    [DEMO_USER.name, DEMO_USER.email, hash],
  );
  const userId = rows[0].id;
  await pool.query('DELETE FROM readings WHERE user_id = $1', [userId]);

  const readings = sampleReadings(today);
  for (const r of readings) {
    await pool.query('INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)', [userId, r.date, r.slot, r.value]);
  }
  return { userId, count: readings.length, from: readings[0].date, to: today };
}

seed()
  .then(({ count, from, to }) => {
    console.log(`Seeded ${count} readings (${from} to ${to}) for the demo user.`);
    console.log(`Log in with ${DEMO_USER.email} / ${DEMO_USER.password}`);
  })
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
