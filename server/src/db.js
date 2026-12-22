import pg from 'pg';
import { parseDatabaseUrl } from './config.js';

// Opens no connection. pg connects on the first query, and the caller that
// creates the pool must end it.
export function createPool(databaseUrl) {
  const pool = new pg.Pool({ connectionString: parseDatabaseUrl(databaseUrl) });
  // An idle connection that breaks emits 'error', which would stop the process
  // without a listener. The pool drops that client, and the next query reports
  // a database that is still unreachable.
  pool.on('error', () => {});
  return pool;
}
