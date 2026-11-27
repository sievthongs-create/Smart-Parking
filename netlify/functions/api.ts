import express from 'express';
import serverless from 'serverless-http';
import apiRouter from '../../src/server/api';
import { ensureAccountsInitialized } from '../../src/server/auth';
import { initPersistentStore } from '../../src/server/dataStore';

const app = express();

// Body Parser
app.use(express.json());

// CORS headers for Netlify serverless execution
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-CSRF-Token, X-Requested-With');
  res.header('Access-Control-Allow-Credentials', 'true');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

// Middleware to ensure persistent storage and accounts are initialized on cold starts
app.use(async (req, res, next) => {
  try {
    initPersistentStore();
    await ensureAccountsInitialized();
    next();
  } catch (err) {
    console.error('[Netlify Function API] Initialization error:', err);
    next(err);
  }
});

// Function health probe
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    environment: 'netlify-serverless-function',
    timestamp: new Date().toISOString(),
  });
});

// Mount the API router across all Netlify redirect aliases
app.use('/api', apiRouter);
app.use('/.netlify/functions/api', apiRouter);
app.use('/', apiRouter);

export const handler = serverless(app);
