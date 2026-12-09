import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { requireAuth } from './auth.js';
import { errorHandler, HttpError } from './errors.js';
import { authRoutes } from './routes/auth.js';
import { userRoutes } from './routes/users.js';
import { projectRoutes } from './routes/projects.js';
import { taskRoutes } from './routes/tasks.js';
import { dashboardRoutes } from './routes/dashboard.js';

/**
 * Construit l'application Express. La base et la configuration sont injectées,
 * ce qui permet aux tests de travailler sur une base SQLite en mémoire.
 */
export function createApp({ db, config }) {
  const app = express();
  app.set('trust proxy', 'loopback');

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: { 'img-src': ["'self'", 'data:'], 'style-src': ["'self'", "'unsafe-inline'"] },
      },
    }),
  );
  app.use('/api', cors({ origin: config.corsOrigin }));
  app.use('/api', express.json({ limit: '100kb' }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: config.authRateLimit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) =>
      res.status(429).json({
        error: { code: 'TOO_MANY_REQUESTS', message: 'Trop de tentatives, réessayez dans quelques minutes.' },
      }),
  });

  const requireUser = requireAuth(db, config.jwtSecret);
  const deps = { db, config, requireUser, authLimiter };

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes(deps));
  app.use('/api/users', requireUser, userRoutes(deps));
  app.use('/api/projects', requireUser, projectRoutes(deps));
  app.use('/api/tasks', requireUser, taskRoutes(deps));
  app.use('/api/dashboard', requireUser, dashboardRoutes(deps));
  app.use('/api', (req) => {
    throw new HttpError(404, 'NOT_FOUND', `Route inconnue : ${req.method} ${req.originalUrl}`);
  });

  // En production, l'API sert aussi le front compilé (frontend/dist) avec repli SPA sur index.html.
  if (config.staticDir && fs.existsSync(path.join(config.staticDir, 'index.html'))) {
    app.use(express.static(config.staticDir, { index: false, maxAge: '1h' }));
    app.get('/{*path}', (req, res) => res.sendFile(path.join(config.staticDir, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
