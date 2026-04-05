import request from 'supertest';
import app from '../src/app.js';
import { createTestDb, seedUser } from './helpers.js';

// Patch the db module to use our in-memory instance
import * as dbModule from '../src/db.js';
const db = createTestDb();
dbModule.getDb = () => db;

describe('POST /api/v1/auth/register', () => {
  test('creates a new user and returns token', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice', email: 'alice@test.com', password: 'Secure@123',
    });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.role).toBe('viewer');
    expect(res.body.data.user.password_hash).toBeUndefined();
  });

  test('rejects duplicate email with 409', async () => {
    seedUser(db, { email: 'dup@test.com' });
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Dup', email: 'dup@test.com', password: 'Secure@123',
    });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  test('rejects short password with 422', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Bob', email: 'bob@test.com', password: 'short',
    });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0].field).toBe('password');
  });

  test('rejects invalid email with 422', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Eve', email: 'not-an-email', password: 'Secure@123',
    });
    expect(res.status).toBe(422);
  });
});

describe('POST /api/v1/auth/login', () => {
  beforeAll(() => seedUser(db, { email: 'login@test.com', password: 'Login@1234' }));

  test('returns token on valid credentials', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'login@test.com', password: 'Login@1234',
    });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeDefined();
  });

  test('rejects wrong password with 401', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'login@test.com', password: 'WrongPassword',
    });
    expect(res.status).toBe(401);
  });

  test('rejects unknown email with 401', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'nobody@test.com', password: 'Any@1234',
    });
    expect(res.status).toBe(401);
  });
});
