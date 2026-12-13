import { Router } from 'express';
import { asyncRoute } from '../http.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireModule } from '../middleware/requireModule.js';
import {
  createRole,
  createUser,
  listModules,
  listRoles,
  listUsers,
  updateRole,
  updateUser,
} from '../services/accessService.js';

export const accessRouter = Router();
accessRouter.use(requireAuth);

accessRouter.get('/modules', requireModule('roles'), asyncRoute(async (_req, res) => {
  res.json({ modules: listModules() });
}));

accessRouter.get('/roles', requireModule('users', 'roles'), asyncRoute(async (_req, res) => {
  res.json({ roles: await listRoles() });
}));

accessRouter.post('/roles', requireModule('roles'), asyncRoute(async (req, res) => {
  const role = await createRole(req.body || {});
  res.status(201).json({ role });
}));

accessRouter.patch('/roles/:id', requireModule('roles'), asyncRoute(async (req, res) => {
  const role = await updateRole(req.session.userId, req.params.id, req.body || {});
  res.json({ role });
}));

accessRouter.get('/users', requireModule('users'), asyncRoute(async (_req, res) => {
  res.json({ users: await listUsers() });
}));

accessRouter.post('/users', requireModule('users'), asyncRoute(async (req, res) => {
  const user = await createUser(req.body || {});
  res.status(201).json({ user });
}));

accessRouter.patch('/users/:id', requireModule('users'), asyncRoute(async (req, res) => {
  const user = await updateUser(req.session.userId, req.params.id, req.body || {});
  res.json({ user });
}));
