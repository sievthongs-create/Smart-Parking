import 'dotenv/config';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import apiRouter from './src/server/api';
import { ensureAccountsInitialized } from './src/server/auth';
import { startTelegramLongPolling } from './src/server/telegramBot';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  // Dev server inside the container must bind to port 3000.
  // Port 8080 is reserved for nginx reverse proxy which directs incoming web traffic to 3000.
  const PORT = process.env.APP_PORT ? parseInt(process.env.APP_PORT, 10) : 3000;

  // JSON Body Parser
  app.use(express.json());

  // Mount API endpoints
  app.use('/api', apiRouter);

  // Health endpoint for Cloud / container probes
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() });
  });

  // Mount Vite middleware in development mode
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // In production, serve static built files from dist
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  // Start listening immediately to satisfy startup probes
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Parking Full-Stack Server running on http://0.0.0.0:${PORT}`);
    console.log(`Security: Strict Role-Based Access Control and Developer Console active.`);

    // Initialize security accounts and password hashes asynchronously without delaying port binding
    ensureAccountsInitialized()
      .then(() => {
        console.log('[Auth] Security demo accounts verified and ready.');
      })
      .catch((authErr) => {
        console.error('[Auth] Failed to initialize demo accounts:', authErr);
      });

    // Start background listener for live Telegram App incoming messages
    startTelegramLongPolling().catch((tgErr) => {
      console.error('[Telegram Bot] Failed to initialize long-polling:', tgErr);
    });
  });
}

startServer().catch((err) => {
  console.error('Fatal Server Error:', err);
  process.exit(1);
});
