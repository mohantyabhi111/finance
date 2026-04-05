import { Router } from 'express';
import { register, login } from '../services/auth.service.js';
import { validate, registerSchema, loginSchema } from '../validators/index.js';

const router = Router();

// POST /api/v1/auth/register
router.post('/register', validate(registerSchema), async (req, res, next) => {
  try {
    const result = await register(req.body);
    res.status(201).json({ success: true, data: result });
  } catch (err) { next(err); }
});

// POST /api/v1/auth/login
router.post('/login', validate(loginSchema), async (req, res, next) => {
  try {
    const result = await login(req.body);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
});

export default router;
