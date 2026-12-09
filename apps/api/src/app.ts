import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { env } from './config/env.js';
import { routes } from './routes/index.js';
import { notFound } from './middleware/not-found.js';
import { errorHandler } from './middleware/error-handler.js';
export const app = express();
app.disable('x-powered-by');
app.use(
  helmet({
    strictTransportSecurity: false,
    contentSecurityPolicy: {
      useDefaults: false,
      directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"], baseUri: ["'none'"] },
    },
  }),
  (_req, res, next) => {
    res.set({
      'Cache-Control': 'no-store',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    });
    next();
  },
  rateLimit({
    windowMs: 60_000,
    limit: 120,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests.' } },
  }),
  cors({ origin: env.origins, methods: ['GET', 'HEAD'] }),
  express.json({ limit: '32kb', inflate: false }),
);
app.get('/', (_req, res) =>
  res.json({ success: true, data: { service: 'stychco-api', api: '/api/v1' } }),
);
app.use('/api/v1', routes);
app.use(notFound, errorHandler);
