import bcrypt from 'bcrypt';
import rateLimit from 'express-rate-limit';
import { Router } from 'express';
import { loadAccount, presentAccount } from '../access/account.js';
import { asyncRoute, httpError } from '../http.js';
import { getModels } from '../models/index.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireModule } from '../middleware/requireModule.js';
import { normalizeTheme } from '../themeDefaults.js';

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Wait a few minutes and try again.' },
});

const dummyHashPromise = bcrypt.hash('not-a-real-password', 12);

function readCredentials(body) {
  return {
    username: String(body?.username || '').trim().toLowerCase(),
    password: String(body?.password || ''),
  };
}

function regenerate(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => (error ? reject(error) : resolve()));
  });
}

export const authRouter = Router();

authRouter.post('/login', authLimiter, asyncRoute(async (req, res) => {
  const { username, password } = readCredentials(req.body);
  const { User } = getModels();
  const user = await User.findOne({ where: { username } });
  const hash = user?.passwordHash || await dummyHashPromise;
  const matches = await bcrypt.compare(password, hash);
  if (!user || !matches) throw httpError(401, 'Invalid username or password.');
  await regenerate(req);
  req.session.userId = user.id;
  const account = await loadAccount(user.id);
  res.json({ user: presentAccount(account.user, account.role, account.areas) });
}));

authRouter.post('/logout', asyncRoute(async (req, res) => {
  await new Promise((resolve) => {
    req.session.destroy(() => resolve());
  });
  res.clearCookie('mindo.sid');
  res.json({ ok: true });
}));

authRouter.get('/me', requireAuth, asyncRoute(async (req, res) => {
  const account = await loadAccount(req.session.userId);
  if (!account) throw httpError(401, 'Sign in required.');
  res.json({ user: presentAccount(account.user, account.role, account.areas) });
}));

export const settingsRouter = Router();

settingsRouter.patch('/theme', requireAuth, requireModule('appearance'), asyncRoute(async (req, res) => {
  let theme;
  try {
    theme = normalizeTheme(req.body);
  } catch (error) {
    throw httpError(400, error.message);
  }
  const account = req.account;
  account.user.theme = theme;
  await account.user.save();
  const refreshed = await loadAccount(account.user.id);
  res.json({ user: presentAccount(refreshed.user, refreshed.role, refreshed.areas) });
}));
