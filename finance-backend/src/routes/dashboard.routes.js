import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole }  from '../middleware/rbac.middleware.js';
import * as dashboardService from '../services/dashboard.service.js';

const router = Router();
router.use(authenticate);

// GET /api/v1/dashboard/summary — all roles
router.get('/summary', (req, res, next) => {
  try {
    res.json({ success: true, data: dashboardService.getSummary() });
  } catch (err) { next(err); }
});

// GET /api/v1/dashboard/categories — all roles
router.get('/categories', (req, res, next) => {
  try {
    res.json({ success: true, data: dashboardService.getCategoryBreakdown() });
  } catch (err) { next(err); }
});

// GET /api/v1/dashboard/trends — analyst, admin
router.get('/trends', requireRole('analyst', 'admin'), (req, res, next) => {
  try {
    res.json({ success: true, data: dashboardService.getMonthlyTrends() });
  } catch (err) { next(err); }
});

// GET /api/v1/dashboard/recent — all roles
router.get('/recent', (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);
    res.json({ success: true, data: dashboardService.getRecentActivity(limit) });
  } catch (err) { next(err); }
});

export default router;
