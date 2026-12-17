import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(here, '../..');

// One .env file in the repository root serves the server, the seed script and the tests.
dotenv.config({ path: path.join(ROOT_DIR, '.env'), quiet: true });

const isTest = process.env.NODE_ENV === 'test' || Boolean(process.env.VITEST);

export const config = {
  isTest,
  port: Number(process.env.PORT || 4000),
  databaseUrl: isTest
    ? process.env.TEST_DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/sweety_test'
    : process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/sweety',
  jwtSecret: process.env.JWT_SECRET || (isTest ? 'test-secret' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  timezone: process.env.APP_TIMEZONE || 'Asia/Kolkata',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
};

export function assertConfig() {
  if (!config.jwtSecret) {
    throw new Error('JWT_SECRET is not set. Copy .env.example to .env and set a long random value.');
  }
}
