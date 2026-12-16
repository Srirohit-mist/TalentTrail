import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import careerRoutes from './routes/careerRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import opportunityRoutes from './routes/opportunityRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import communityRoutes from './routes/communityRoutes.js';

export function createApp() {
  const app = express();
  const allowedOrigins = new Set([
    ...String(env.clientUrl || '').split(',').map((url) => url.trim()).filter(Boolean),
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]);

  app.use(helmet({ crossOriginResourcePolicy: false }));
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (allowedOrigins.has(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin is not allowed by CORS.'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '4mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Latency & server-side timeout safety guard (prevents hanging sockets)
  app.use((req, res, next) => {
    const start = Date.now();
    res.setTimeout(35000, () => {
      if (!res.headersSent) {
        console.error(`Request timeout guard triggered: ${req.method} ${req.originalUrl}`);
        res.status(504).json({ error: 'Server processing timed out. Please retry.' });
      }
    });
    res.on('finish', () => {
      const ms = Date.now() - start;
      if (ms > 1000) {
        console.warn(`Slow API [${ms}ms] ${req.method} ${req.originalUrl}`);
      }
    });
    next();
  });

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api', limiter);

  // Password and reset endpoints are intentionally much stricter than normal API reads.
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many authentication attempts. Please wait 15 minutes and try again.' },
  });
  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/register', authLimiter);
  app.use('/api/auth/forgot-password', authLimiter);
  app.use('/api/auth/reset-password', authLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'TalentTrail India AI Career Intelligence API',
      timestamp: new Date().toISOString(),
      aiProviders: {
        gemini: Boolean(env.geminiApiKey),
      },
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/user', userRoutes);
  app.use('/api/careers', careerRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/opportunities', opportunityRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/community', communityRoutes);

  app.use((error, _req, res, _next) => {
    console.error('Unhandled API Error:', error);
    if (!res.headersSent) {
      res.status(error.status || 500).json({ error: error.message || 'Internal Server Error' });
    }
  });

  return app;
}
