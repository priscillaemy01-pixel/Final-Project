const request = require('supertest');
const app = require('../app');

describe('application middleware', () => {
  test('health route returns a successful JSON response', async () => {
    await request(app)
      .get('/api/health')
      .expect(200, { status: 'ok' });
  });

  test('allows cross-origin requests and preflights', async () => {
    await request(app)
      .get('/api/health')
      .set('Origin', 'https://client.example')
      .expect('Access-Control-Allow-Origin', '*')
      .expect(200);

    await request(app)
      .options('/api/watchlist')
      .set('Origin', 'https://client.example')
      .set('Access-Control-Request-Method', 'GET')
      .expect('Access-Control-Allow-Origin', '*')
      .expect(204);
  });

  test('unknown routes return a JSON 404 response', async () => {
    await request(app)
      .get('/unknown')
      .expect(404, { error: 'Not found', path: '/unknown' });
  });

  test('malformed JSON receives a formatted 400 response', async () => {
    await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":')
      .expect(400, { error: 'The request body must contain valid JSON.' });
  });
});
