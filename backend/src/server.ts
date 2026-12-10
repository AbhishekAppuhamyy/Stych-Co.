import { app } from './app.js';
import { createServer } from 'node:http';
import { env } from './config/env.js';
const server = createServer(
  { headersTimeout: 15_000, requestTimeout: 30_000, keepAliveTimeout: 5_000 },
  app,
);
server.setTimeout(30_000, (socket) => socket.destroy());
server.once('error', () => {
  console.error('API listener failed. Check host and port.');
  process.exitCode = 1;
});
server.listen(env.port, env.host, () => console.info('API listening on', env.host, env.port));
function shutdown() {
  server.close((error) => {
    if (error) process.exitCode = 1;
  });
  setTimeout(() => server.closeAllConnections(), 10000).unref();
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
