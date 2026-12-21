import http from 'http';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { initializeDataStore } from './services/repository.js';
import { attachSocketServer } from './sockets/groupSocket.js';
import { createApp } from './app.js';

async function bootstrap() {
  await connectDatabase();
  await initializeDataStore();

  const app = createApp();
  const server = http.createServer(app);
  attachSocketServer(server);

  server.listen(env.port, '0.0.0.0', () => {
    console.log(
      `\n🚀 Swiggy Campus API running on http://localhost:${env.port}` +
        `\n   MCP Mode: ${env.swiggyMcp.mode.toUpperCase()} (${env.swiggyMcp.foodUrl})` +
        `\n   OAuth: Google=${env.google.enabled ? 'ON' : 'DEMO'}, GitHub=${env.github.enabled ? 'ON' : 'DEMO'}, SwiggyPKCE=ON\n`
    );
  });

  // Graceful shutdown for Docker / Kubernetes / Render
  const shutdown = async (signal) => {
    console.log(`\n[Server] Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 8000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  console.error('[Bootstrap Error]', err);
  process.exit(1);
});
