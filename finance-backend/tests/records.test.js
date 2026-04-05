import request from 'supertest';
import app from '../src/app.js';
import { createTestDb, seedUser, seedRecord } from './helpers.js';

import * as dbModule from '../src/db.js';
const db = createTestDb();
dbModule.getDb = () => db;

let adminToken, analystToken, viewerToken, adminId, recordId;

beforeAll(() => {
  ({ user: { id: adminId }, token: adminToken }   = seedUser(db, { email: 'a@t.com', role: 'admin' }));
  ({ token: analystToken } = seedUser(db, { email: 'b@t.com', role: 'analyst' }));
  ({ token: viewerToken }  = seedUser(db, { email: 'c@t.com', role: 'viewer' }));
  const r = seedRecord(db, adminId, { category: 'Salary', type: 'income', amount: 3000 });
  recordId = r.id;
});

describe('POST /api/v1/records', () => {
  test('analyst can create a record', async () => {
    const res = await request(app)
      .post('/api/v1/records')
      .set('Authorization', `Bearer ${analystToken}`)
      .send({ amount: 250, type: 'expense', category: 'Rent', date: '2024-03-05' });
    expect(res.status).toBe(201);
    expect(res.body.data.category).toBe('Rent');
  });

  test('viewer cannot create a record — 403', async () => {
    const res = await request(app)
      .post('/api/v1/records')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ amount: 100, type: 'expense', category: 'Food', date: '2024-03-05' });
    expect(res.status).toBe(403);
  });

  test('missing amount returns 422', async () => {
    const res = await request(app)
      .post('/api/v1/records')
      .set('Authorization', `Bearer ${analystToken}`)
      .send({ type: 'expense', category: 'Food', date: '2024-03-05' });
    expect(res.status).toBe(422);
    expect(res.body.error.details[0].field).toBe('amount');
  });

  test('unauthenticated request returns 401', async () => {
    const res = await request(app).post('/api/v1/records').send({
      amount: 100, type: 'expense', category: 'Food', date: '2024-03-05',
    });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/v1/records', () => {
  test('viewer can list records', async () => {
    const res = await request(app)
      .get('/api/v1/records')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.records)).toBe(true);
    expect(res.body.data).toHaveProperty('total');
    expect(res.body.data).toHaveProperty('totalPages');
  });

  test('filter by type=income returns only income records', async () => {
    const res = await request(app)
      .get('/api/v1/records?type=income')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(200);
    res.body.data.records.forEach(r => expect(r.type).toBe('income'));
  });

  test('filter by category', async () => {
    const res = await request(app)
      .get('/api/v1/records?category=Salary')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(200);
    res.body.data.records.forEach(r => expect(r.category).toBe('Salary'));
  });
});

describe('PATCH /api/v1/records/:id', () => {
  test('analyst can update a record', async () => {
    const res = await request(app)
      .patch(`/api/v1/records/${recordId}`)
      .set('Authorization', `Bearer ${analystToken}`)
      .send({ amount: 3500 });
    expect(res.status).toBe(200);
    expect(res.body.data.amount).toBe(3500);
  });

  test('viewer cannot update — 403', async () => {
    const res = await request(app)
      .patch(`/api/v1/records/${recordId}`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ amount: 1 });
    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/v1/records/:id', () => {
  test('viewer and analyst cannot delete — 403', async () => {
    for (const token of [viewerToken, analystToken]) {
      const res = await request(app)
        .delete(`/api/v1/records/${recordId}`)
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(403);
    }
  });

  test('admin can soft-delete a record', async () => {
    const res = await request(app)
      .delete(`/api/v1/records/${recordId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(204);
  });

  test('deleted record is no longer visible', async () => {
    const res = await request(app)
      .get(`/api/v1/records/${recordId}`)
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(404);
  });
});
