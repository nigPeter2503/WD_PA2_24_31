import { once } from 'node:events';
import { createApp } from './app.js';
import { ConfigError, loadConfig, requireJwtSecret } from './config.js';
import { createPool } from './db.js';

// npm start: serves the API on PORT, on every interface. It never creates the
// schema or loads data; npm run seed does.

// Messages of our own errors are safe to show. Any other error may repeat an
// address or a value, so only its code is shown.
function describeError(error) {
  if (error instanceof ConfigError) {
    return error.message;
  }
  const code = /^[A-Z0-9_]{3,40}$/.test(error?.code) ? error.code : 'unknown';
  return `Unexpected error (code ${code}).`;
}

let pool;
try {
  const config = loadConfig();
  requireJwtSecret(config);
  pool = createPool(config.databaseUrl);
  const server = createApp({ config, pool }).listen(config.port);
  await once(server, 'listening');
  console.log(`Server listening on port ${config.port}.`);
} catch (error) {
  console.error(`Server not started: ${describeError(error)}`);
  process.exitCode = 1;
  await pool?.end();
}
