import { fileURLToPath } from 'node:url';

// The only module that reads process.env. Importing it reads nothing.
// Error messages name the variable and never repeat its value.

const DEFAULT_ENV_FILE = fileURLToPath(new URL('../.env', import.meta.url));
const DEFAULT_POSTGRES_PORT = '5432';

export class ConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ConfigError';
  }
}

function readText(env, name) {
  const value = env[name];
  return value === undefined || value.trim() === '' ? undefined : value;
}

function readPort(env, name) {
  const value = readText(env, name);
  if (value === undefined) {
    return undefined;
  }
  const port = /^\d{1,5}$/.test(value) ? Number(value) : 0;
  if (port < 1 || port > 65535) {
    throw new ConfigError(`${name} must be a whole number from 1 to 65535.`);
  }
  return port;
}

// pg fills a missing host, port, user or database from PG* variables or from
// local defaults. Every part must therefore come from DATABASE_URL itself.
export function parseDatabaseUrl(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new ConfigError('DATABASE_URL is required.');
  }
  // One malformed escape makes pg misread the valid escapes elsewhere.
  if (/%(?![0-9a-f]{2})/i.test(value)) {
    throw new ConfigError('DATABASE_URL has a malformed percent escape. Write a literal % as %25.');
  }
  let url;
  try {
    url = new URL(value);
  } catch {
    // The original error holds the whole address, password included.
    throw new ConfigError('DATABASE_URL is not a valid address.');
  }
  if (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:') {
    throw new ConfigError('DATABASE_URL must start with postgres:// or postgresql://.');
  }
  if (!url.hostname || !url.username || url.pathname.length < 2) {
    throw new ConfigError('DATABASE_URL must name a user, a host and a database.');
  }
  if (!url.port) {
    url.port = DEFAULT_POSTGRES_PORT;
  }
  // URL has already refused a port above 65535.
  if (Number(url.port) < 1) {
    throw new ConfigError('DATABASE_URL must use a port from 1 to 65535.');
  }
  // pg lets these query keys replace the user, host and port checked above.
  if (['host', 'port', 'user'].some((key) => url.searchParams.has(key))) {
    throw new ConfigError('DATABASE_URL must not set host, port or user in its query.');
  }
  return url.href;
}

// Values already in the environment win over the file. Only a missing file is
// accepted, because the environment may hold everything already.
export function loadEnvFile(path = DEFAULT_ENV_FILE) {
  try {
    process.loadEnvFile(path);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }
}

// Reads only the object it is given. PORT and DATABASE_URL are required. Any
// other setting is undefined when blank, for the code that needs it to check.
export function parseConfig(env) {
  const port = readPort(env, 'PORT');
  if (port === undefined) {
    throw new ConfigError('PORT is required.');
  }
  return {
    port,
    databaseUrl: parseDatabaseUrl(env.DATABASE_URL),
    jwtSecret: readText(env, 'JWT_SECRET'),
    appNow: readText(env, 'APP_NOW'),
    uploadDir: readText(env, 'UPLOAD_DIR'),
    smtp: {
      host: readText(env, 'SMTP_HOST'),
      port: readPort(env, 'SMTP_PORT'),
      user: readText(env, 'SMTP_USER'),
      pass: readText(env, 'SMTP_PASS'),
    },
    mailFrom: readText(env, 'MAIL_FROM'),
    vnpay: {
      tmnCode: readText(env, 'VNP_TMN_CODE'),
      hashSecret: readText(env, 'VNP_HASH_SECRET'),
      payUrl: readText(env, 'VNP_PAY_URL'),
      returnUrl: readText(env, 'VNP_RETURN_URL'),
    },
  };
}

// Only the server signs tokens. The seed runs without this setting.
export function requireJwtSecret(config) {
  if (typeof config.jwtSecret !== 'string' || config.jwtSecret.trim() === '') {
    throw new ConfigError('JWT_SECRET is required.');
  }
}

export function loadConfig() {
  loadEnvFile();
  return parseConfig(process.env);
}
