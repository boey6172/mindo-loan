import { loadAccount } from '../access/account.js';

export function requireModule(...keys) {
  return async (req, res, next) => {
    try {
      const account = await loadAccount(req.session.userId);
      if (!account) {
        res.status(401).json({ error: 'Sign in required.' });
        return;
      }
      if (!keys.some((key) => account.areas.includes(key))) {
        res.status(403).json({ error: 'You do not have access to this.' });
        return;
      }
      req.account = account;
      next();
    } catch (error) {
      next(error);
    }
  };
}
