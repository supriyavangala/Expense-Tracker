const fs = require('fs');
const path = require('path');
const request = require('supertest');
const createApp = require('../src/app');

const TEST_DATA_FILE = path.join(__dirname, 'tmp.test-expenses.json');

let app;

beforeEach(() => {
  // Fresh empty file before every test so tests don't leak state into each other.
  fs.writeFileSync(TEST_DATA_FILE, '[]', 'utf-8');
  app = createApp({ dataFile: TEST_DATA_FILE });
});

afterAll(() => {
  if (fs.existsSync(TEST_DATA_FILE)) fs.unlinkSync(TEST_DATA_FILE);
});

const sample = (overrides = {}) => ({
  title: 'Groceries',
  amount: 45.5,
  category: 'Food',
  date: '2026-07-01',
  ...overrides,
});

describe('GET /health', () => {
  it('returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});

describe('POST /api/expenses', () => {
  it('creates an expense and returns 201 with a generated id', async () => {
    const res = await request(app).post('/api/expenses').send(sample());
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: 'Groceries',
      amount: 45.5,
      category: 'Food',
      date: '2026-07-01',
    });
    expect(res.body.id).toBeDefined();
  });

  it('rejects a missing title', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .send(sample({ title: '' }));
    expect(res.status).toBe(400);
    expect(res.body.errors.join(' ')).toMatch(/title/i);
  });

  it('rejects a non-positive amount', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .send(sample({ amount: -5 }));
    expect(res.status).toBe(400);
    expect(res.body.errors.join(' ')).toMatch(/amount/i);
  });

  it('rejects a malformed date', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .send(sample({ date: '07/01/2026' }));
    expect(res.status).toBe(400);
    expect(res.body.errors.join(' ')).toMatch(/date/i);
  });

  it('rejects a missing category', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .send(sample({ category: '' }));
    expect(res.status).toBe(400);
  });
});

describe('GET /api/expenses', () => {
  it('returns an empty list initially', async () => {
    const res = await request(app).get('/api/expenses');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('returns all created expenses', async () => {
    await request(app).post('/api/expenses').send(sample({ title: 'Rent', category: 'Housing' }));
    await request(app).post('/api/expenses').send(sample({ title: 'Coffee', category: 'Food' }));

    const res = await request(app).get('/api/expenses');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
  });

  it('filters by category (case-insensitive)', async () => {
    await request(app).post('/api/expenses').send(sample({ title: 'Rent', category: 'Housing' }));
    await request(app).post('/api/expenses').send(sample({ title: 'Coffee', category: 'Food' }));

    const res = await request(app).get('/api/expenses?category=food');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].title).toBe('Coffee');
  });
});

describe('GET /api/expenses/:id', () => {
  it('returns a single expense by id', async () => {
    const created = await request(app).post('/api/expenses').send(sample());
    const res = await request(app).get(`/api/expenses/${created.body.id}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(created.body.id);
  });

  it('returns 404 for an unknown id', async () => {
    const res = await request(app).get('/api/expenses/does-not-exist');
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/expenses/:id', () => {
  it('deletes an existing expense and returns 204', async () => {
    const created = await request(app).post('/api/expenses').send(sample());
    const del = await request(app).delete(`/api/expenses/${created.body.id}`);
    expect(del.status).toBe(204);

    const list = await request(app).get('/api/expenses');
    expect(list.body).toHaveLength(0);
  });

  it('returns 404 when deleting an unknown id', async () => {
    const res = await request(app).delete('/api/expenses/does-not-exist');
    expect(res.status).toBe(404);
  });
});

describe('GET /api/expenses/total', () => {
  it('computes overall and per-category totals', async () => {
    await request(app).post('/api/expenses').send(sample({ amount: 20, category: 'Food' }));
    await request(app).post('/api/expenses').send(sample({ amount: 30, category: 'Food' }));
    await request(app).post('/api/expenses').send(sample({ amount: 100, category: 'Housing' }));

    const res = await request(app).get('/api/expenses/total');
    expect(res.status).toBe(200);
    expect(res.body.overall).toBe(150);
    expect(res.body.byCategory).toEqual({ Food: 50, Housing: 100 });
  });

  it('returns zero totals when there are no expenses', async () => {
    const res = await request(app).get('/api/expenses/total');
    expect(res.body).toEqual({ overall: 0, byCategory: {} });
  });
});

describe('GET /api/expenses/summary/monthly', () => {
  it('groups totals by year-month', async () => {
    await request(app).post('/api/expenses').send(sample({ amount: 20, date: '2026-06-15' }));
    await request(app).post('/api/expenses').send(sample({ amount: 30, date: '2026-06-20' }));
    await request(app).post('/api/expenses').send(sample({ amount: 10, date: '2026-07-01' }));

    const res = await request(app).get('/api/expenses/summary/monthly');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ '2026-06': 50, '2026-07': 10 });
  });
});

describe('data persistence', () => {
  it('persists expenses to the data file across app instances', async () => {
    await request(app).post('/api/expenses').send(sample());

    const secondApp = createApp({ dataFile: TEST_DATA_FILE });
    const res = await request(secondApp).get('/api/expenses');
    expect(res.body).toHaveLength(1);
  });
});
