import fs from 'node:fs';
import path from 'node:path';
import { loadConfig } from './config.js';
import { openDb } from './db.js';
import { createApp } from './app.js';

const config = loadConfig();
fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });
const db = openDb(config.dbFile);
const app = createApp({ db, config });

const server = app.listen(config.port, () => {
  console.log(`[taskflow] API prête sur http://localhost:${config.port}/api`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
  });
}
