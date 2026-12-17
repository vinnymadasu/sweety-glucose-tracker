import { describe, expect, it } from 'vitest';
import { daysFromToday, signedInAgent } from './helpers.js';

const yesterday = daysFromToday(-1);

describe('adding a reading', () => {
  it('saves a valid reading', async () => {
    const agent = await signedInAgent();
    const res = await agent.post('/api/readings').send({ date: yesterday, slot: 'after_lunch', value: 145 });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ date: yesterday, slot: 'after_lunch', slotLabel: 'After lunch', value: 145 });
  });

  // The five rules from the assignment, each with its exact message.
  it.each([
    ['value is required', { value: '' }, 'value', 'Please enter a glucose value.'],
    ['value below 40', { value: 39 }, 'value', 'Value must be between 40 and 600 mg/dl.'],
    ['value above 600', { value: 601 }, 'value', 'Value must be between 40 and 600 mg/dl.'],
    ['value with decimals', { value: 120.5 }, 'value', 'Value must be a whole number (no decimals).'],
    ['date in the future', { date: daysFromToday(1) }, 'date', 'Date cannot be in the future.'],
  ])('rejects %s', async (_name, change, field, message) => {
    const agent = await signedInAgent();
    const res = await agent.post('/api/readings').send({ date: yesterday, slot: 'after_lunch', value: 120, ...change });
    expect(res.status).toBe(400);
    expect(res.body.errors[field]).toBe(message);
  });

  it('accepts the boundary values 40 and 600 and today as a date', async () => {
    const agent = await signedInAgent();
    expect((await agent.post('/api/readings').send({ date: daysFromToday(0), slot: 'morning_fasting', value: 40 })).status).toBe(201);
    expect((await agent.post('/api/readings').send({ date: daysFromToday(0), slot: 'after_dinner', value: 600 })).status).toBe(201);
  });

  it('allows only one reading per slot per day', async () => {
    const agent = await signedInAgent();
    await agent.post('/api/readings').send({ date: yesterday, slot: 'after_lunch', value: 150 });
    const res = await agent.post('/api/readings').send({ date: yesterday, slot: 'after_lunch', value: 160 });
    expect(res.status).toBe(409);
    expect(res.body.message).toBe('You already have an After lunch reading for this date.');
  });

  it('allows at most 4 readings per day', async () => {
    const agent = await signedInAgent();
    for (const slot of ['morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner']) {
      expect((await agent.post('/api/readings').send({ date: yesterday, slot, value: 110 })).status).toBe(201);
    }
    const res = await agent.post('/api/readings').send({ date: yesterday, slot: 'after_lunch', value: 130 });
    expect(res.status).toBe(409);
    expect(res.body.message).toBe('You can add only 4 readings per day.');
  });
});

describe('editing and deleting', () => {
  it('updates a reading and checks the slot rule against the other readings only', async () => {
    const agent = await signedInAgent();
    const { body: first } = await agent.post('/api/readings').send({ date: yesterday, slot: 'morning_fasting', value: 95 });
    await agent.post('/api/readings').send({ date: yesterday, slot: 'after_breakfast', value: 160 });

    // Same slot as itself is fine
    const keep = await agent.put(`/api/readings/${first.id}`).send({ date: yesterday, slot: 'morning_fasting', value: 99 });
    expect(keep.status).toBe(200);
    expect(keep.body.value).toBe(99);

    // Moving it onto a slot that is already taken is not
    const clash = await agent.put(`/api/readings/${first.id}`).send({ date: yesterday, slot: 'after_breakfast', value: 99 });
    expect(clash.status).toBe(409);
    expect(clash.body.message).toBe('You already have an After breakfast reading for this date.');
  });

  it('deletes a reading', async () => {
    const agent = await signedInAgent();
    const { body } = await agent.post('/api/readings').send({ date: yesterday, slot: 'after_dinner', value: 180 });
    expect((await agent.delete(`/api/readings/${body.id}`)).status).toBe(204);
    expect((await agent.get(`/api/readings/${body.id}`)).status).toBe(404);
  });
});

describe('privacy', () => {
  it("never shows, edits or deletes another user's readings", async () => {
    const owner = await signedInAgent();
    const other = await signedInAgent();
    const { body } = await owner.post('/api/readings').send({ date: yesterday, slot: 'after_lunch', value: 150 });

    expect((await other.get('/api/readings')).body.data).toEqual([]);
    expect((await other.get(`/api/readings/${body.id}`)).status).toBe(404);
    expect((await other.put(`/api/readings/${body.id}`).send({ date: yesterday, slot: 'after_lunch', value: 99 })).status).toBe(404);
    expect((await other.delete(`/api/readings/${body.id}`)).status).toBe(404);
    expect((await owner.get(`/api/readings/${body.id}`)).body.value).toBe(150);
  });
});

describe('listing with pagination', () => {
  it('pages through readings, newest day first', async () => {
    const agent = await signedInAgent();
    for (let day = 1; day <= 5; day += 1) {
      await agent.post('/api/readings').send({ date: daysFromToday(-day), slot: 'morning_fasting', value: 100 + day });
    }
    const page1 = await agent.get('/api/readings?page=1&limit=2');
    expect(page1.body.pagination).toEqual({ page: 1, limit: 2, total: 5, totalPages: 3 });
    expect(page1.body.data.map((r) => r.date)).toEqual([daysFromToday(-1), daysFromToday(-2)]);
    const page3 = await agent.get('/api/readings?page=3&limit=2');
    expect(page3.body.data.map((r) => r.date)).toEqual([daysFromToday(-5)]);
  });

  it('rejects a nonsense page size', async () => {
    const agent = await signedInAgent();
    expect((await agent.get('/api/readings?limit=1000')).status).toBe(400);
  });
});
