import { Router } from 'express';
import { asyncRoute } from '../http.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireModule } from '../middleware/requireModule.js';
import {
  closeLoan,
  createLoan,
  getLoan,
  listLoans,
  listProducts,
  payoffQuote,
  previewLoan,
  postPayment,
  renameLoan,
  reversePayment,
  scheduleBetween,
  waiveCharge,
} from '../services/loanService.js';

export const loanRouter = Router();
loanRouter.use(requireAuth);

loanRouter.get('/loan-products', requireModule('loans'), asyncRoute(async (_req, res) => {
  res.json({ products: await listProducts() });
}));

loanRouter.get('/loans', requireModule('loans'), asyncRoute(async (req, res) => {
  res.json({ loans: await listLoans(req.session.userId) });
}));

loanRouter.post('/loans/preview', requireModule('loans'), asyncRoute(async (req, res) => {
  res.json({ preview: await previewLoan(req.session.userId, req.body || {}) });
}));

loanRouter.post('/loans', requireModule('loans'), asyncRoute(async (req, res) => {
  const loan = await createLoan(req.session.userId, req.body || {});
  res.status(201).json({ loan });
}));

loanRouter.get('/loans/:id', requireModule('loans'), asyncRoute(async (req, res) => {
  res.json({ loan: await getLoan(req.session.userId, req.params.id) });
}));

loanRouter.patch('/loans/:id', requireModule('loans'), asyncRoute(async (req, res) => {
  res.json({ loan: await renameLoan(req.session.userId, req.params.id, req.body?.name) });
}));

loanRouter.post('/loans/:id/payments', requireModule('payments'), asyncRoute(async (req, res) => {
  const result = await postPayment(req.session.userId, req.params.id, req.body || {});
  res.status(201).json(result);
}));

loanRouter.get('/loans/:id/payoff', requireModule('payments'), asyncRoute(async (req, res) => {
  res.json({ payoff: await payoffQuote(req.session.userId, req.params.id, req.query.date) });
}));

loanRouter.post('/loans/:id/charges/:chargeId/waive', requireModule('payments'), asyncRoute(async (req, res) => {
  const loan = await waiveCharge(req.session.userId, req.params.id, req.params.chargeId);
  res.json({ loan });
}));

loanRouter.post('/loans/:id/close', requireModule('payments'), asyncRoute(async (req, res) => {
  res.json({ loan: await closeLoan(req.session.userId, req.params.id) });
}));

loanRouter.post('/payments/:id/reversals', requireModule('payments'), asyncRoute(async (req, res) => {
  res.status(201).json({ loan: await reversePayment(req.session.userId, req.params.id) });
}));

loanRouter.get('/schedule', requireModule('schedule', 'calendar'), asyncRoute(async (req, res) => {
  const items = await scheduleBetween(req.session.userId, req.query.from, req.query.to);
  res.json({ items });
}));
