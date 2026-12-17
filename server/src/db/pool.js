import pg from 'pg';
import { config } from '../config.js';

// Return DATE columns as plain 'YYYY-MM-DD' strings. Converting them to JavaScript Date objects
// would shift them by the server's time zone and show readings on the wrong day.
pg.types.setTypeParser(1082, (value) => value);
// NUMERIC (used for rounded averages) as a number instead of a string.
pg.types.setTypeParser(1700, (value) => (value === null ? null : Number(value)));
// COUNT(*) returns BIGINT; counts here are always small.
pg.types.setTypeParser(20, (value) => Number(value));

export const pool = new pg.Pool({ connectionString: config.databaseUrl });

export function query(text, params) {
  return pool.query(text, params);
}
