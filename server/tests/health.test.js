const request = require('supertest');
const createApp = require('../src/app');

describe('Health Check', () => {
  it('GET /api/health returns 200 and connected db status', async () => {
    const app = createApp();
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.db).toBe('connected');
  });

  it('GET /api/unknown returns 404 with standard error shape', async () => {
    const app = createApp();
    const res = await request(app).get('/api/unknown');
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('NOT_FOUND');
    expect(typeof res.body.message).toBe('string');
  });
});
