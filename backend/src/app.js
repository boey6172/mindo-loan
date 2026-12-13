import connectPgSimple from 'connect-pg-simple';
import express from 'express';
import session from 'express-session';
import { getSequelize } from './database/connection.js';
import { accessRouter } from './routes/access.js';
import { authRouter, settingsRouter } from './routes/auth.js';
import { borrowerRouter } from './routes/borrowers.js';
import { loanRouter } from './routes/loans.js';

const PgSession = connectPgSimple(session);

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));
  app.use(session({
    store: new PgSession({
      conObject: { connectionString: process.env.DATABASE_URL },
      createTableIfMissing: true,
    }),
    name: 'mindo.sid',
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  }));

  app.use('/api/auth', authRouter);
  app.use('/api/settings', settingsRouter);
  app.use('/api', accessRouter);
  app.use('/api', borrowerRouter);
  app.use('/api', loanRouter);

  app.use((error, _req, res, _next) => {
    const status = error.status || 500;
    if (status >= 500) console.error(error);
    res.status(status).json({
      error: status >= 500 ? 'Something went wrong.' : error.message,
    });
  });

  return app;
}

export function assertDatabase() {
  getSequelize();
}
