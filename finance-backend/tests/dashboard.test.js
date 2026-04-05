import request from 'supertest';
import app from '../src/app.js';
import { createTestDb, seedUser, seedRecord } from './helpers.js';

import * as dbModule from '../src/db.js';
const db = createTestDb();
dbModule.getDb = () => db;

let adminToken, analystToken, viewerToken, adminId;

beforeAll(() => {
  ({ user: { id: adminId }, token: adminToken }   = seedUser(db, { email: 'da@t.com', role: 'admin' }));
  ({ token: analystToken } = seedUser(db, { email: 'db@t.com', role: 'analyst' }));
  ({ token: viewerToken }  = seedUser(db, { email: 'dc@t.com', role: 'viewer' }));

  // Seed varied records for meaningful aggregations
  seedRecord(db, adminId, { amount: 5000, type: 'income',  category: 'Salary',      date: '2024-03-01' });
  seedRecord(db, adminId, { amount: 1200, type: 'expense', category: 'Rent',         date: '2024-03-05' });
  seedRecord(db, adminId, { amount:  300, type: 'expense', category: 'Groceries',    date: '2024-03-10' });
  seedRecord(db, adminId, { amount: 2000, type: 'income',  category: 'Freelance',    date: '2024-02-15' });
  seedRecord(db, adminId, { amount:  500, type: 'expense', category: 'Rent',         date: '2024-02-20' });
});

describe('GET /api/v1/dashboard/summary', () => {
  test('returns correct totals', async () => {
    const res = await request(app)
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(200);
    const { data } = res.body;
    expect(data.totalIncome).toBe(7000);
    expect(data.totalExpenses).toBe(2000);
    expect(data.netBalance).toBe(5000);
    expect(data.recordCount).toBe(5);
  });

  test('unauthenticated returns 401', async () => {
    const res = await request(app).get('/api/v1/dashboard/summary');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/v1/dashboard/categories', () => {
  test('all roles can access category breakdown', async () => {
    const res = await request(app)
      .get('/api/v1/dashboard/categories')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    const rent = res.body.data.find(c => c.category === 'Rent' && c.type === 'expense');
    expect(rent).toBeDefined();
    expect(rent.total).toBe(1700);
  });
});

describe('GET /api/v1/dashboard/trends', () => {
  test('analyst and admin can access trends', async () => {
    for (const token of [analystToken, adminToken]) {
      const res = await request(app)
        .get('/api/v1/dashboard/trends')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    }
  });

  test('viewer cannot access trends — 403', async () => {
    const res = await request(app)
      .get('/api/v1/dashboard/trends')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(403);
  });
});

describe('GET /api/v1/dashboard/recent', () => {
  test('returns at most 10 records by default', async () => {
    const res = await request(app)
      .get('/api/v1/dashboard/recent')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(10);
  });
});
