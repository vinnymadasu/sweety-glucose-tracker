import { assertConfig, config } from './config.js';
import { runMigrations } from './db/migrate.js';
import { createApp } from './app.js';

assertConfig();
// Pending migrations run on start, so a fresh database works without an extra step.
await runMigrations({ log: (message) => console.log(`[migrate] ${message}`) });

createApp().listen(config.port, () => {
  console.log(`Sweety API listening on http://localhost:${config.port} (dates checked in ${config.timezone})`);
});
