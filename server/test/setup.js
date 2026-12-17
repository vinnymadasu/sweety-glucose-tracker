import { afterAll, beforeAll, beforeEach } from 'vitest';
import { pool } from '../src/db/pool.js';
import { runMigrations } from '../src/db/migrate.js';

// Runs against TEST_DATABASE_URL (see .env.example). Every test starts with empty tables.
beforeAll(async () => {
  await runMigrations();
});

beforeEach(async () => {
  await pool.query('TRUNCATE readings, users RESTART IDENTITY CASCADE');
});

afterAll(async () => {
  await pool.end();
});
