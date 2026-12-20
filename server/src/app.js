import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import endpointRoutes from './routes/endpointRoutes.js';
import requestRoutes from './routes/requestRoutes.js';
import webhookRoutes from './routes/webhookRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // Strict CORS for authenticated dashboard APIs; webhook receiver allows external callers
  app.use(
    '/api',
    cors({
      origin: (origin, callback) => {
        if (!origin || env.clientUrls.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use('/hooks', cors({ origin: true, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'] }));

  // Capture rawBody buffer for webhook signature verification
  const preserveRawBody = (req, _res, buf) => {
    if (buf && buf.length > 0) {
      req.rawBody = buf.toString('utf8');
    }
  };

  app.use(
    express.json({
      limit: env.maxPayloadSize,
      verify: preserveRawBody,
    })
  );
  app.use(
    express.urlencoded({
      extended: true,
      limit: env.maxPayloadSize,
      verify: preserveRawBody,
    })
  );
  app.use(
    express.text({
      type: ['text/*', 'application/xml', 'application/x-ndjson'],
      limit: env.maxPayloadSize,
      verify: preserveRawBody,
    })
  );

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'tracebox-server' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/endpoints', endpointRoutes);
  app.use('/api/requests', requestRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/hooks', webhookRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
