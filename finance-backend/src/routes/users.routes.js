import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole }  from '../middleware/rbac.middleware.js';
import { validate, updateRoleSchema, updateStatusSchema } from '../validators/index.js';
import * as userService from '../services/user.service.js';

const router = Router();
router.use(authenticate);

// GET /api/v1/users/me — any authenticated user
router.get('/me', (req, res) => {
  const { password_hash: _, ...user } = req.user;
  res.json({ success: true, data: user });
});

// All routes below: admin only
router.use(requireRole('admin'));

// GET /api/v1/users
router.get('/', (req, res, next) => {
  try {
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 20;
    res.json({ success: true, data: userService.listUsers({ page, limit }) });
  } catch (err) { next(err); }
});

// GET /api/v1/users/:id
router.get('/:id', (req, res, next) => {
  try {
    res.json({ success: true, data: userService.getUserById(req.params.id) });
  } catch (err) { next(err); }
});

// PATCH /api/v1/users/:id/role
router.patch('/:id/role', validate(updateRoleSchema), (req, res, next) => {
  try {
    res.json({ success: true, data: userService.updateRole(req.params.id, req.body.role) });
  } catch (err) { next(err); }
});

// PATCH /api/v1/users/:id/status
router.patch('/:id/status', validate(updateStatusSchema), (req, res, next) => {
  try {
    res.json({ success: true, data: userService.updateStatus(req.params.id, req.body.status) });
  } catch (err) { next(err); }
});

export default router;
