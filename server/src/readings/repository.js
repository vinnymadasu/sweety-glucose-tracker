import { query } from '../db/pool.js';
import { SLOT_ORDER_SQL, slotLabel } from './slots.js';

const COLUMNS = 'id, reading_date, slot, value, created_at, updated_at';

/** Database row -> API shape. */
export function toReading(row) {
  return {
    id: row.id,
    date: row.reading_date,
    slot: row.slot,
    slotLabel: slotLabel(row.slot),
    value: row.value,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function findById(userId, id) {
  const { rows } = await query(`SELECT ${COLUMNS} FROM readings WHERE id = $1 AND user_id = $2`, [id, userId]);
  return rows[0] ? toReading(rows[0]) : null;
}

/** Readings already stored for one day, optionally leaving one out (the reading being edited). */
export async function findForDay(userId, date, excludeId = null) {
  const { rows } = await query(
    `SELECT ${COLUMNS} FROM readings
      WHERE user_id = $1 AND reading_date = $2 AND ($3::int IS NULL OR id <> $3)
      ORDER BY ${SLOT_ORDER_SQL}`,
    [userId, date, excludeId],
  );
  return rows.map(toReading);
}

export async function create(userId, { date, slot, value }) {
  const { rows } = await query(
    `INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4) RETURNING ${COLUMNS}`,
    [userId, date, slot, value],
  );
  return toReading(rows[0]);
}

export async function update(userId, id, { date, slot, value }) {
  const { rows } = await query(
    `UPDATE readings SET reading_date = $3, slot = $4, value = $5, updated_at = now()
      WHERE id = $1 AND user_id = $2 RETURNING ${COLUMNS}`,
    [id, userId, date, slot, value],
  );
  return rows[0] ? toReading(rows[0]) : null;
}

export async function remove(userId, id) {
  const { rowCount } = await query('DELETE FROM readings WHERE id = $1 AND user_id = $2', [id, userId]);
  return rowCount > 0;
}

/** One page of a user's readings, newest day first, slots in time order. Optional date range. */
export async function list(userId, { page, limit, from = null, to = null }) {
  const params = [userId, from, to];
  const where = `user_id = $1 AND ($2::date IS NULL OR reading_date >= $2) AND ($3::date IS NULL OR reading_date <= $3)`;
  const { rows: countRows } = await query(`SELECT COUNT(*) AS total FROM readings WHERE ${where}`, params);
  const { rows } = await query(
    `SELECT ${COLUMNS} FROM readings WHERE ${where}
      ORDER BY reading_date DESC, ${SLOT_ORDER_SQL} ASC
      LIMIT $4 OFFSET $5`,
    [...params, limit, (page - 1) * limit],
  );
  const total = countRows[0].total;
  return { data: rows.map(toReading), pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}
