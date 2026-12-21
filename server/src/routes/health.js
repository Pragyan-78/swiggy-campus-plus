import express from 'express';
import { getDbState } from '../config/db.js';
import { env } from '../config/env.js';

const router = express.Router();
const startedAt = Date.now();

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'swiggy-campus-api',
    uptimeSec: Math.round((Date.now() - startedAt) / 1000),
    timestamp: new Date().toISOString(),
  });
});

router.get('/ready', (_req, res) => {
  const db = getDbState();
  res.json({
    ready: true,
    database: db,
    mcpMode: env.swiggyMcp.mode,
    oauthProviders: {
      google: env.google.enabled,
      github: env.github.enabled,
      swiggyPkce: true,
    },
    memoryMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
  });
});

export default router;
