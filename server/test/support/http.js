import { once } from 'node:events';
import { createServer } from 'node:http';
import request from 'supertest';

// Serves the app on a free loopback port while the callback runs, and passes it
// a supertest client for that server. The server is closed even when the
// callback fails, and the callback's result or error is passed on.
export async function withHttpServer(app, callback) {
  const server = createServer(app);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    return await callback(request(server));
  } finally {
    const closed = once(server, 'close');
    server.close();
    server.closeAllConnections();
    await closed;
  }
}
