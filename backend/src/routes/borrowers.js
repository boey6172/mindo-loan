import { Router } from 'express';
import { asyncRoute } from '../http.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireModule } from '../middleware/requireModule.js';
import {
  createBorrower,
  getBorrower,
  listBorrowers,
  updateBorrower,
} from '../services/borrowerService.js';

export const borrowerRouter = Router();
borrowerRouter.use(requireAuth, requireModule('borrowers'));

borrowerRouter.get('/borrowers', asyncRoute(async (req, res) => {
  res.json({ borrowers: await listBorrowers(req.session.userId) });
}));

borrowerRouter.post('/borrowers', asyncRoute(async (req, res) => {
  const borrower = await createBorrower(req.session.userId, req.body || {});
  res.status(201).json({ borrower });
}));

borrowerRouter.get('/borrowers/:id', asyncRoute(async (req, res) => {
  res.json({ borrower: await getBorrower(req.session.userId, req.params.id) });
}));

borrowerRouter.patch('/borrowers/:id', asyncRoute(async (req, res) => {
  res.json({ borrower: await updateBorrower(req.session.userId, req.params.id, req.body || {}) });
}));
