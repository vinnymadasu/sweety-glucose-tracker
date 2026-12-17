import { describe, expect, it } from 'vitest';
import { signedInAgent } from './helpers.js';

async function add(agent, date, slot, value) {
  const res = await agent.post('/api/readings').send({ date, slot, value });
  if (res.status !== 201) throw new Error(JSON.stringify(res.body));
}

describe('reports (selected date 15 Oct 2026, as in the assignment)', () => {
  it('builds daily, month-to-date and monthly reports with the right ranges and numbers', async () => {
    const agent = await signedInAgent();
    await add(agent, '2026-09-01', 'morning_fasting', 90); // previous month
    await add(agent, '2026-09-30', 'after_dinner', 181); // previous month
    await add(agent, '2026-10-01', 'after_lunch', 150); // month-to-date
    await add(agent, '2026-10-15', 'morning_fasting', 100); // daily + month-to-date
    await add(agent, '2026-10-15', 'after_breakfast', 101); // daily + month-to-date
    await add(agent, '2026-10-16', 'after_lunch', 300); // after the selected date: in none of them

    const res = await agent.get('/api/reports?date=2026-10-15');
    expect(res.status).toBe(200);
    const { daily, monthToDate, monthly } = res.body;

    expect(daily).toMatchObject({ from: '2026-10-15', to: '2026-10-15', count: 2, highest: 101, lowest: 100, average: 100.5 });
    expect(daily.readings.map((r) => `${r.slotLabel} ${r.value}`)).toEqual(['Morning (fasting) 100', 'After breakfast 101']);

    // (150 + 100 + 101) / 3 = 117.0
    expect(monthToDate).toMatchObject({ from: '2026-10-01', to: '2026-10-15', count: 3, highest: 150, lowest: 100, average: 117 });

    // (90 + 181) / 2 = 135.5
    expect(monthly).toMatchObject({ from: '2026-09-01', to: '2026-09-30', count: 2, highest: 181, lowest: 90, average: 135.5 });
  });

  it('rounds the average to one decimal', async () => {
    const agent = await signedInAgent();
    await add(agent, '2026-10-15', 'morning_fasting', 100);
    await add(agent, '2026-10-15', 'after_breakfast', 100);
    await add(agent, '2026-10-15', 'after_lunch', 101);
    const res = await agent.get('/api/reports/daily?date=2026-10-15');
    expect(res.body.average).toBe(100.3); // 100.333...
  });

  it('returns an empty report (count 0, no numbers) when there are no readings', async () => {
    const agent = await signedInAgent();
    const res = await agent.get('/api/reports/monthly?date=2026-10-15');
    expect(res.body).toMatchObject({ count: 0, highest: null, lowest: null, average: null });
  });

  it('refuses a report for a future date', async () => {
    const agent = await signedInAgent();
    const res = await agent.get('/api/reports/daily?date=2999-01-01');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Date cannot be in the future.');
  });
});
