import request from 'supertest';
import { createApp } from '../src/app.js';
import { config } from '../src/config.js';
import { todayIn } from '../src/lib/dates.js';

export const app = createApp();

let userCount = 0;

/** A supertest agent that keeps the login cookie, signed up as a fresh user. */
export async function signedInAgent(overrides = {}) {
  userCount += 1;
  const agent = request.agent(app);
  const body = { name: `Test User ${userCount}`, email: `user${userCount}@example.com`, password: 'password123', ...overrides };
  const res = await agent.post('/api/auth/register').send(body);
  if (res.status !== 201) throw new Error(`signup failed: ${res.status} ${JSON.stringify(res.body)}`);
  return agent;
}

/** A date relative to today in the app's time zone, as YYYY-MM-DD. */
export function daysFromToday(days) {
  const [y, m, d] = todayIn(config.timezone).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
