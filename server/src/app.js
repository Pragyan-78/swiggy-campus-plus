import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import { env } from './config/env.js';
import healthRoutes from './routes/health.js';
import authRoutes from './routes/auth.js';
import mealRoutes from './routes/meals.js';
import aiRoutes from './routes/ai.js';
import groupOrderRoutes from './routes/groupOrders.js';
import subscriptionRoutes from './routes/subscriptions.js';
import orderRoutes from './routes/orders.js';
import mcpRoutes from './routes/mcp.js';
import dineoutRoutes from './routes/dineout.js';
import rewardsRoutes from './routes/rewards.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(
    helmet({
      contentSecurityPolicy: false, // Allows SPA inline scripts/fonts cleanly
      crossOriginEmbedderPolicy: false,
    })
  );
  app.use(
    cors({
      origin: env.isProd ? [env.clientUrl, env.serverUrl] : true,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser(env.cookieSecret));
  if (env.nodeEnv !== 'test') {
    app.use(morgan(env.isProd ? 'combined' : 'dev'));
  }

  // API rate limiting (defends auth & MCP endpoints)
  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 180,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api', apiLimiter);

  // Health & readiness probes
  app.use('/', healthRoutes);

  // Core API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/meals', mealRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/group-orders', groupOrderRoutes);
  app.use('/api/subscriptions', subscriptionRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/mcp', mcpRoutes);
  app.use('/api/dineout', dineoutRoutes);
  app.use('/api/rewards', rewardsRoutes);

  // Serve built React SPA in production / unified Docker deployment
  const clientDist = path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get(/^(?!\/api|\/health|\/ready|\/socket\.io).*/, (_req, res) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use('/api', notFoundHandler);
  app.use(errorHandler);
  return app;
}
