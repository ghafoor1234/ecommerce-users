const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db');

const TEST_EMAIL = 'integration.test@example.com';

beforeAll(async () => {
  // Create the table in the real PostgreSQL database
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
});

afterEach(async () => {
  // Clean up test data after every test
  await pool.query('DELETE FROM users WHERE email = $1', [TEST_EMAIL]);
});

afterAll(async () => {
  await pool.end();
});

describe('POST /users', () => {
  it('creates a user and stores it in the database', async () => {
    const res = await request(app)
      .post('/users')
      .send({ name: 'Test User', email: TEST_EMAIL, password: 'Secret123!' });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: 'Test User', email: TEST_EMAIL });
    expect(res.body.id).toBeDefined();
    expect(res.body.password).toBeUndefined();
    expect(res.body.password_hash).toBeUndefined();

    // Verify directly in the database
    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [TEST_EMAIL]);
    expect(rows).toHaveLength(1);
    expect(rows[0].name).toBe('Test User');
    expect(rows[0].id).toBe(res.body.id);
    expect(rows[0].password_hash).not.toBe('Secret123!');
  });

  it('rejects duplicate emails with 409', async () => {
    const body = { name: 'Test User', email: TEST_EMAIL, password: 'Secret123!' };
    await request(app).post('/users').send(body).expect(201);
    await request(app).post('/users').send(body).expect(409);

    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [TEST_EMAIL]);
    expect(rows).toHaveLength(1);
  });

  it('returns 400 when required fields are missing', async () => {
    const res = await request(app).post('/users').send({ email: TEST_EMAIL });
    expect(res.status).toBe(400);
  });
});