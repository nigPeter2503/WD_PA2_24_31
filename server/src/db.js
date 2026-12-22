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

// Runs work(client) in one transaction on one connection. An error rolls
// everything back, and a connection that cannot be trusted any more is closed.
export async function withTransaction(pool, work) {
  const client = await pool.connect();
  // The pool listens only to idle clients. A connection that breaks while it is
  // checked out also fails the running query, which reports it.
  const ignoreError = () => {};
  client.on('error', ignoreError);
  let brokenBy;
  try {
    await client.query('BEGIN');
    const result = await work(client);
    // PostgreSQL answers COMMIT with ROLLBACK when a statement had failed.
    const { command } = await client.query('COMMIT');
    if (command !== 'COMMIT') {
      throw new Error('The transaction was rolled back.');
    }
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      brokenBy = rollbackError;
    }
    throw error;
  } finally {
    client.off('error', ignoreError);
    client.release(brokenBy);
  }
}
