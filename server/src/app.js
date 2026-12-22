import express from 'express';
import { handleError, handleUnknownPath } from './errors.js';

// Builds the app without listening, reading settings or opening a connection.
// No body parser is mounted here: a route reads its body only after it has
// checked the caller, and uploads are not JSON.
export function createApp() {
  const app = express();
  app.disable('x-powered-by');

  app.use(handleUnknownPath);
  app.use(handleError);
  return app;
}
