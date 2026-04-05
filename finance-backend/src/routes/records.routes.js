import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole }  from '../middleware/rbac.middleware.js';
import {
  validate,
  createRecordSchema,
  updateRecordSchema,
  recordQuerySchema,
} from '../validators/index.js';
import * as recordService from '../services/record.service.js';

const router = Router();
router.use(authenticate);

// GET /api/v1/records — all roles
router.get('/', validate(recordQuerySchema, 'query'), (req, res, next) => {
  try {
    const result = recordService.listRecords(req.query);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
});

// GET /api/v1/records/:id — all roles
router.get('/:id', (req, res, next) => {
  try {
    res.json({ success: true, data: recordService.getRecordById(req.params.id) });
  } catch (err) { next(err); }
});

// POST /api/v1/records — analyst, admin
router.post('/',
  requireRole('analyst', 'admin'),
  validate(createRecordSchema),
  (req, res, next) => {
    try {
      const record = recordService.createRecord(req.user.id, req.body);
      res.status(201).json({ success: true, data: record });
    } catch (err) { next(err); }
  }
);

// PATCH /api/v1/records/:id — analyst, admin
router.patch('/:id',
  requireRole('analyst', 'admin'),
  validate(updateRecordSchema),
  (req, res, next) => {
    try {
      const record = recordService.updateRecord(req.params.id, req.body);
      res.json({ success: true, data: record });
    } catch (err) { next(err); }
  }
);

// DELETE /api/v1/records/:id — admin only
router.delete('/:id', requireRole('admin'), (req, res, next) => {
  try {
    recordService.deleteRecord(req.params.id);
    res.status(204).send();
  } catch (err) { next(err); }
});

export default router;
