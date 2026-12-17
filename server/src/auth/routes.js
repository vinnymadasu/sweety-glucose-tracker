import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { config } from '../config.js';
import { query } from '../db/pool.js';
import { HttpError, validationError } from '../lib/errors.js';
import { COOKIE_NAME, requireAuth, signToken } from './middleware.js';

export const authRouter = Router();

const BCRYPT_ROUNDS = 10;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const publicUser = (row) => ({ id: row.id, name: row.name, email: row.email });

function setLoginCookie(res, user) {
  res.cookie(COOKIE_NAME, signToken(user), {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.cookieSecure,
    maxAge: SEVEN_DAYS_MS,
  });
}

function validateSignup({ name, email, password } = {}) {
  const errors = {};
  if (typeof name !== 'string' || !name.trim()) errors.name = 'Please enter your name.';
  else if (name.trim().length > 100) errors.name = 'Name must be 100 characters or fewer.';
  if (typeof email !== 'string' || !EMAIL.test(email.trim())) errors.email = 'Please enter a valid email address.';
  if (typeof password !== 'string' || password.length < 8) errors.password = 'Password must be at least 8 characters.';
  else if (password.length > 72) errors.password = 'Password must be 72 characters or fewer.'; // bcrypt's limit
  return errors;
}

authRouter.post('/register', async (req, res) => {
  const errors = validateSignup(req.body);
  if (Object.keys(errors).length) throw validationError(errors);

  const name = req.body.name.trim();
  const email = req.body.email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(req.body.password, BCRYPT_ROUNDS);
  try {
    const { rows } = await query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email',
      [name, email, passwordHash],
    );
    setLoginCookie(res, rows[0]);
    res.status(201).json({ user: publicUser(rows[0]) });
  } catch (error) {
    if (error.code === '23505') {
      throw new HttpError(409, 'An account with this email already exists.', { email: 'An account with this email already exists.' });
    }
    throw error;
  }
});

authRouter.post('/login', async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!email || !password) throw validationError({ email: 'Please enter your email and password.' });

  const { rows } = await query('SELECT id, name, email, password_hash FROM users WHERE email = $1', [email]);
  // The same message for an unknown email and a wrong password, so the form does not reveal who has an account.
  if (!rows[0] || !(await bcrypt.compare(password, rows[0].password_hash))) {
    throw new HttpError(401, 'Invalid email or password.');
  }
  setLoginCookie(res, rows[0]);
  res.json({ user: publicUser(rows[0]) });
});

authRouter.post('/logout', (_req, res) => {
  res.clearCookie(COOKIE_NAME, { httpOnly: true, sameSite: 'lax', secure: config.cookieSecure });
  res.status(204).end();
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const { rows } = await query('SELECT id, name, email FROM users WHERE id = $1', [req.user.id]);
  if (!rows[0]) throw new HttpError(401, 'Please log in.');
  res.json({ user: publicUser(rows[0]) });
});
