import express from 'express';
import { createListAdmins } from './admins.js';
import { createAuthenticate, createSignIn, readJsonObject, requireRole } from './auth.js';
import { requireJwtSecret } from './config.js';
import { handleError, handleUnknownPath } from './errors.js';

// Builds the app without listening, reading settings or opening a connection.
// It refuses to be built without a JWT_SECRET. The caller owns the pool.
// No body parser is mounted for all routes: a route reads its body only after it
// has checked the caller, and uploads are not JSON.
export function createApp({ config, pool }) {
  requireJwtSecret(config);
  const { jwtSecret } = config;
  const authenticate = createAuthenticate({ jwtSecret, pool });

  const app = express();
  app.disable('x-powered-by');

  app.post('/api/auth/login', readJsonObject, createSignIn({ jwtSecret, pool }));
  app.get('/api/admins', authenticate, requireRole('superadmin'), createListAdmins({ pool }));

  app.use(handleUnknownPath);
  app.use(handleError);
  return app;
}
