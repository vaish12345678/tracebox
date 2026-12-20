import http from 'http';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { initSocket } from './services/socketService.js';

async function start() {
  try {
    await connectDB();

    const app = createApp();
    const server = http.createServer(app);
    initSocket(server);

    server.listen(env.port, () => {
      console.log(`[TraceBox] Server running on http://localhost:${env.port}`);
      console.log(`[TraceBox] Accepting webhooks at ${env.publicBaseUrl}/hooks/:endpointId`);
      console.log(`[TraceBox] Local forwarding override: ${env.allowLocalForwarding ? 'ENABLED (dev only)' : 'DISABLED (SSRF protected)'}`);
    });
  } catch (err) {
    console.error('[TraceBox] Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
