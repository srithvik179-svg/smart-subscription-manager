import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { pool as defaultPool } from './db/pool.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFound.js';
import { createSubscriptionRepository } from './repositories/subscriptionRepository.js';
import { createApiRouter } from './routes/index.js';
import { createSubscriptionService } from './services/subscriptionService.js';

export function createApp({ pool = defaultPool, enableLogging = true } = {}) {
  const app = express();

  const allowedOrigins = env.corsOrigin
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error(`CORS origin not allowed: ${origin}`));
        }
      },
    })
  );
  app.use(express.json({ limit: '1mb' }));

  if (enableLogging && env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  const repository = createSubscriptionRepository(pool);
  const service = createSubscriptionService(repository);

  app.get('/', (_req, res) => {
    res.json({
      name: 'Smart Subscription & Recurring Payment Manager API',
      version: '1.0.0',
      health: '/api/health',
    });
  });

  app.use('/api', createApiRouter(service));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
