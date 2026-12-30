import { createHash } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { ConfigError, loadConfig } from './config.js';
import { createPool, withTransaction } from './db.js';
import * as data from './seed-data.js';
import { drawPreviewSet, PreviewError, publishPreviewSet, resolveUploadRoot } from './seed-previews.js';

// npm run seed: creates the gradstudio schema in a database without one, and
// puts the starting data back in a database that this command created.
//
// It touches only the tables listed below, in one transaction, and only after it
// has checked that the schema is its own and unchanged. Starting the server
// never runs it.

const SCHEMA_FILE = new URL('../db/schema.sql', import.meta.url);
const APPLICATION = 'gradstudio';
const SCHEMA_VERSION = 2;

class SeedError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SeedError';
  }
}

// Parents first. json_populate_recordset turns the one JSON parameter into rows
// of the table's own type, so no statement is put together from strings.
const LOADS = [
  ['users', 'INSERT INTO gradstudio.users SELECT * FROM json_populate_recordset(NULL::gradstudio.users, $1)'],
  [
    'userCredentials',
    'INSERT INTO gradstudio.user_credentials SELECT * FROM json_populate_recordset(NULL::gradstudio.user_credentials, $1)',
  ],
  ['settings', 'INSERT INTO gradstudio.settings SELECT * FROM json_populate_recordset(NULL::gradstudio.settings, $1)'],
  [
    'dailyBreaks',
    'INSERT INTO gradstudio.daily_breaks SELECT * FROM json_populate_recordset(NULL::gradstudio.daily_breaks, $1)',
  ],
  ['rooms', 'INSERT INTO gradstudio.rooms SELECT * FROM json_populate_recordset(NULL::gradstudio.rooms, $1)'],
  ['services', 'INSERT INTO gradstudio.services SELECT * FROM json_populate_recordset(NULL::gradstudio.services, $1)'],
  ['packages', 'INSERT INTO gradstudio.packages SELECT * FROM json_populate_recordset(NULL::gradstudio.packages, $1)'],
  ['extras', 'INSERT INTO gradstudio.extras SELECT * FROM json_populate_recordset(NULL::gradstudio.extras, $1)'],
  [
    'samplePhotos',
    'INSERT INTO gradstudio.sample_photos SELECT * FROM json_populate_recordset(NULL::gradstudio.sample_photos, $1)',
  ],
  ['reviews', 'INSERT INTO gradstudio.reviews SELECT * FROM json_populate_recordset(NULL::gradstudio.reviews, $1)'],
  [
    'conversations',
    'INSERT INTO gradstudio.conversations SELECT * FROM json_populate_recordset(NULL::gradstudio.conversations, $1)',
  ],
  [
    'proposals',
    'INSERT INTO gradstudio.proposals SELECT * FROM json_populate_recordset(NULL::gradstudio.proposals, $1)',
  ],
  [
    'proposalMilestones',
    'INSERT INTO gradstudio.proposal_milestones SELECT * FROM json_populate_recordset(NULL::gradstudio.proposal_milestones, $1)',
  ],
  ['messages', 'INSERT INTO gradstudio.messages SELECT * FROM json_populate_recordset(NULL::gradstudio.messages, $1)'],
  ['bookings', 'INSERT INTO gradstudio.bookings SELECT * FROM json_populate_recordset(NULL::gradstudio.bookings, $1)'],
  [
    'bookingExtras',
    'INSERT INTO gradstudio.booking_extras SELECT * FROM json_populate_recordset(NULL::gradstudio.booking_extras, $1)',
  ],
  [
    'bookingMilestones',
    'INSERT INTO gradstudio.booking_milestones SELECT * FROM json_populate_recordset(NULL::gradstudio.booking_milestones, $1)',
  ],
  ['jobs', 'INSERT INTO gradstudio.jobs SELECT * FROM json_populate_recordset(NULL::gradstudio.jobs, $1)'],
  ['payments', 'INSERT INTO gradstudio.payments SELECT * FROM json_populate_recordset(NULL::gradstudio.payments, $1)'],
  [
    'paymentApplications',
    'INSERT INTO gradstudio.payment_applications SELECT * FROM json_populate_recordset(NULL::gradstudio.payment_applications, $1)',
  ],
  ['photos', 'INSERT INTO gradstudio.photos SELECT * FROM json_populate_recordset(NULL::gradstudio.photos, $1)'],
  [
    'reminders',
    'INSERT INTO gradstudio.reminders SELECT * FROM json_populate_recordset(NULL::gradstudio.reminders, $1)',
  ],
];

// Every table of schema.sql. All but the marker are emptied, children first.
const TABLES = [
  'booking_extras',
  'booking_milestones',
  'bookings',
  'conversations',
  'daily_breaks',
  'extras',
  'jobs',
  'message_request_extras',
  'message_requests',
  'messages',
  'packages',
  'payment_applications',
  'payment_receipts',
  'payment_results',
  'payment_settlements',
  'payments',
  'photos',
  'proposal_milestones',
  'proposals',
  'reminders',
  'reviews',
  'rooms',
  'sample_photos',
  'schema_marker',
  'services',
  'settings',
  'user_credentials',
  'users',
];

const LOCK_TABLES = `
  LOCK TABLE ONLY
    gradstudio.schema_marker, gradstudio.settings, gradstudio.bookings, gradstudio.booking_extras,
    gradstudio.booking_milestones, gradstudio.jobs, gradstudio.payments, gradstudio.payment_settlements,
    gradstudio.payment_results, gradstudio.payment_receipts, gradstudio.payment_applications, gradstudio.photos,
    gradstudio.reminders, gradstudio.conversations, gradstudio.proposals,
    gradstudio.proposal_milestones, gradstudio.messages, gradstudio.message_requests,
    gradstudio.message_request_extras, gradstudio.users, gradstudio.user_credentials,
    gradstudio.daily_breaks, gradstudio.rooms, gradstudio.services, gradstudio.packages,
    gradstudio.extras, gradstudio.sample_photos, gradstudio.reviews
  IN ACCESS EXCLUSIVE MODE`;

const EMPTY_TABLES = `
  DELETE FROM ONLY gradstudio.reminders;
  DELETE FROM ONLY gradstudio.photos;
  DELETE FROM ONLY gradstudio.payment_applications;
  DELETE FROM ONLY gradstudio.payment_receipts;
  DELETE FROM ONLY gradstudio.payment_results;
  DELETE FROM ONLY gradstudio.payment_settlements;
  DELETE FROM ONLY gradstudio.payments;
  DELETE FROM ONLY gradstudio.jobs;
  DELETE FROM ONLY gradstudio.booking_milestones;
  DELETE FROM ONLY gradstudio.booking_extras;
  DELETE FROM ONLY gradstudio.bookings;
  DELETE FROM ONLY gradstudio.message_request_extras;
  DELETE FROM ONLY gradstudio.message_requests;
  DELETE FROM ONLY gradstudio.messages;
  DELETE FROM ONLY gradstudio.proposal_milestones;
  DELETE FROM ONLY gradstudio.proposals;
  DELETE FROM ONLY gradstudio.conversations;
  DELETE FROM ONLY gradstudio.reviews;
  DELETE FROM ONLY gradstudio.sample_photos;
  DELETE FROM ONLY gradstudio.extras;
  DELETE FROM ONLY gradstudio.packages;
  DELETE FROM ONLY gradstudio.services;
  DELETE FROM ONLY gradstudio.rooms;
  DELETE FROM ONLY gradstudio.daily_breaks;
  DELETE FROM ONLY gradstudio.settings;
  DELETE FROM ONLY gradstudio.user_credentials;
  DELETE FROM ONLY gradstudio.users;
  ALTER TABLE gradstudio.users ALTER COLUMN created_order RESTART;
  ALTER TABLE gradstudio.payment_settlements ALTER COLUMN id RESTART;
  ALTER TABLE gradstudio.payment_results ALTER COLUMN id RESTART`;

// One line for everything that makes up the schema. A changed column, a new
// trigger or an extra function changes the lines, and so their digest.
const DESCRIBE_STRUCTURE = `
  WITH ours AS (SELECT oid FROM pg_namespace WHERE nspname = $1),
  tables AS (SELECT * FROM pg_class WHERE relnamespace IN (SELECT oid FROM ours))
  SELECT line FROM (
    SELECT format('relation %s %s %s rls=%s,%s', relkind, relname, relpersistence,
      relrowsecurity, relforcerowsecurity) AS line FROM tables
    UNION ALL
    SELECT format('column %s.%s %s %s notnull=%s identity=%s generated=%s default=%s', c.relname, a.attnum,
      a.attname, format_type(a.atttypid, a.atttypmod), a.attnotnull, a.attidentity, a.attgenerated,
      pg_get_expr(d.adbin, d.adrelid))
      FROM tables c JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
      LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
      WHERE c.relkind <> 'i'
    UNION ALL
    SELECT format('constraint %s.%s %s valid=%s', conrelid::regclass, conname, pg_get_constraintdef(oid), convalidated)
      FROM pg_constraint WHERE connamespace IN (SELECT oid FROM ours)
    UNION ALL
    SELECT format('index %s valid=%s', pg_get_indexdef(i.indexrelid), i.indisvalid)
      FROM pg_index i WHERE i.indrelid IN (SELECT oid FROM tables)
    UNION ALL
    SELECT format('sequence %s start=%s step=%s', s.seqrelid::regclass, s.seqstart, s.seqincrement)
      FROM pg_sequence s WHERE s.seqrelid IN (SELECT oid FROM tables)
    UNION ALL
    SELECT format('trigger %s enabled=%s', pg_get_triggerdef(t.oid), t.tgenabled)
      FROM pg_trigger t WHERE t.tgrelid IN (SELECT oid FROM tables) AND NOT t.tgisinternal
    UNION ALL
    SELECT format('rule %s', pg_get_ruledef(r.oid)) FROM pg_rewrite r WHERE r.ev_class IN (SELECT oid FROM tables)
    UNION ALL
    SELECT format('policy %s.%s', polrelid::regclass, polname)
      FROM pg_policy WHERE polrelid IN (SELECT oid FROM tables)
    UNION ALL
    SELECT format('routine %s', oid::regprocedure) FROM pg_proc WHERE pronamespace IN (SELECT oid FROM ours)
    UNION ALL
    SELECT format('type %s %s', typtype, typname) FROM pg_type WHERE typnamespace IN (SELECT oid FROM ours)
  ) AS parts ORDER BY line COLLATE "C"`;

async function describeStructure(client) {
  const { rows } = await client.query(DESCRIBE_STRUCTURE, [APPLICATION]);
  return createHash('sha256')
    .update(rows.map((row) => row.line).join('\n'))
    .digest('hex');
}

function refuse(reason) {
  return new SeedError(
    `The gradstudio schema in this database ${reason}. Nothing was changed. ` + 'Use a new empty database.',
  );
}

// Returns 'created' or 'reset'. Throws before any change when the schema is not
// exactly the one this command made.
async function prepareSchema(client) {
  const schemas = await client.query(
    'SELECT nspowner = current_user::regrole AS is_ours FROM pg_namespace WHERE nspname = $1',
    [APPLICATION],
  );
  if (schemas.rowCount === 0) {
    await client.query(await readFile(SCHEMA_FILE, 'utf8'));
    await client.query(
      'INSERT INTO gradstudio.schema_marker (id, application, version, structure_sha256) VALUES (1, $1, $2, $3)',
      [APPLICATION, SCHEMA_VERSION, await describeStructure(client)],
    );
    return 'created';
  }
  if (!schemas.rows[0].is_ours) {
    throw refuse('belongs to another user');
  }

  const tables = await client.query(
    `SELECT c.relname AS name, c.relowner = current_user::regrole AS is_ours
       FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = $1 AND c.relkind NOT IN ('i', 'S') ORDER BY c.relname COLLATE "C"`,
    [APPLICATION],
  );
  if (tables.rows.map((table) => table.name).join() !== TABLES.join()) {
    throw refuse('does not hold exactly the expected tables');
  }
  if (tables.rows.some((table) => !table.is_ours)) {
    throw refuse('holds a table of another user');
  }

  await client.query(LOCK_TABLES);
  const markers = await client.query('SELECT application, version, structure_sha256 FROM gradstudio.schema_marker');
  const marker = markers.rows[0];
  if (markers.rowCount !== 1 || marker.application !== APPLICATION) {
    throw refuse('has no valid ownership marker');
  }
  if (marker.version !== SCHEMA_VERSION) {
    throw refuse(`is not version ${SCHEMA_VERSION}`);
  }
  if (marker.structure_sha256 !== (await describeStructure(client))) {
    throw refuse('was changed after it was created');
  }

  // A reset could fail on, or reach into, tables that hang on ours from outside.
  const outside = await client.query(
    `SELECT 1 FROM pg_constraint k
        JOIN pg_class target ON target.oid = k.confrelid
        JOIN pg_namespace n ON n.oid = target.relnamespace
       WHERE n.nspname = $1 AND k.connamespace <> n.oid
      UNION ALL
      SELECT 1 FROM pg_inherits i
        JOIN pg_class c ON c.oid IN (i.inhrelid, i.inhparent)
        JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = $1`,
    [APPLICATION],
  );
  if (outside.rowCount > 0) {
    throw refuse('is used by tables outside it');
  }
  return 'reset';
}

function photoRows(files) {
  return data.previews.map((preview, index) => ({
    id: preview.id,
    booking_id: preview.bookingId,
    number: preview.number,
    file_name: preview.fileName,
    storage_key: files[index].storageKey,
    media_type: 'image/png',
    byte_size: files[index].bytes.length,
    sha256: `\\x${files[index].sha256}`,
    selected: preview.isSelected,
  }));
}

export async function seed({ databaseUrl, uploadDir }) {
  const uploadRoot = await resolveUploadRoot(uploadDir);
  const previewSet = drawPreviewSet(data.previews);
  const rowsByName = { ...data, photos: photoRows(previewSet.files) };

  const pool = createPool(databaseUrl);
  try {
    return await withTransaction(pool, async (client) => {
      // Fixed names only, whatever schemas the role would search.
      await client.query("SET LOCAL search_path = pg_catalog; SET LOCAL lock_timeout = '30s'");
      await client.query("SELECT pg_advisory_xact_lock(hashtextextended('gradstudio seed', 0))");
      const schema = await prepareSchema(client);
      // Before the rows that name the files, and only for a schema of our own.
      await publishPreviewSet(uploadRoot, previewSet);
      if (schema === 'reset') {
        await client.query(EMPTY_TABLES);
      }
      let rowCount = 0;
      for (const [name, statement] of LOADS) {
        const result = await client.query(statement, [JSON.stringify(rowsByName[name])]);
        rowCount += result.rowCount;
      }
      return { schema, rowCount, previewCount: previewSet.files.length };
    });
  } finally {
    await pool.end();
  }
}

// Messages of our own errors are safe to show. Any other error may repeat an
// address, a user name or a value, so only its code is shown.
function describeError(error) {
  if (error instanceof SeedError || error instanceof PreviewError || error instanceof ConfigError) {
    return error.message;
  }
  const code = /^[A-Z0-9_]{3,40}$/.test(error?.code) ? error.code : 'unknown';
  return `Unexpected error (code ${code}).`;
}

async function main() {
  try {
    const { schema, rowCount, previewCount } = await seed(loadConfig());
    console.log(`Seed done: schema ${schema}, ${rowCount} rows, ${previewCount} preview files.`);
  } catch (error) {
    console.error(`Seed failed: ${describeError(error)}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  await main();
}
