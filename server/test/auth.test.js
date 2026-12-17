import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { pool } from '../src/db/pool.js';
import { app } from './helpers.js';

const signup = { name: 'Asha Rao', email: 'Asha@Example.com', password: 'secret-pass' };

describe('sign up and log in', () => {
  it('stores a bcrypt hash, never the plain password', async () => {
    const res = await request(app).post('/api/auth/register').send(signup);
    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({ id: 1, name: 'Asha Rao', email: 'asha@example.com' });

    const { rows } = await pool.query('SELECT password_hash FROM users');
    expect(rows[0].password_hash).not.toContain('secret-pass');
    expect(rows[0].password_hash).toMatch(/^\$2[aby]\$10\$/);
  });

  it('logs in with the right password and sets an httpOnly cookie', async () => {
    await request(app).post('/api/auth/register').send(signup);
    const res = await request(app).post('/api/auth/login').send({ email: 'asha@example.com', password: 'secret-pass' });
    expect(res.status).toBe(200);
    expect(res.headers['set-cookie'][0]).toMatch(/sweety_token=.+HttpOnly/i);
  });

  it('rejects a wrong password with a message that does not reveal whether the email exists', async () => {
    await request(app).post('/api/auth/register').send(signup);
    const wrong = await request(app).post('/api/auth/login').send({ email: 'asha@example.com', password: 'nope-nope' });
    const unknown = await request(app).post('/api/auth/login').send({ email: 'nobody@example.com', password: 'nope-nope' });
    expect(wrong.status).toBe(401);
    expect(wrong.body.message).toBe('Invalid email or password.');
    expect(unknown.body.message).toBe(wrong.body.message);
  });

  it('refuses a second account with the same email', async () => {
    await request(app).post('/api/auth/register').send(signup);
    const res = await request(app).post('/api/auth/register').send({ ...signup, email: 'ASHA@example.com' });
    expect(res.status).toBe(409);
    expect(res.body.errors.email).toBe('An account with this email already exists.');
  });

  it('validates name, email and password length', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: ' ', email: 'not-an-email', password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual({
      name: 'Please enter your name.',
      email: 'Please enter a valid email address.',
      password: 'Password must be at least 8 characters.',
    });
  });

  it('protects the API: no cookie, no access', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/readings')).status).toBe(401);
  });

  it('logs out by clearing the cookie', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send(signup);
    expect((await agent.get('/api/auth/me')).status).toBe(200);
    await agent.post('/api/auth/logout');
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });
});
