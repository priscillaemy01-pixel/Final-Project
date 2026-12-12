const assert = require('node:assert/strict');
const { createServer, get } = require('node:http');
const { once } = require('node:events');
const test = require('node:test');
const app = require('../app');

function getJson(url) {
  return new Promise((resolve, reject) => {
    const request = get(url, { agent: false }, (response) => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => {
        body += chunk;
      });
      response.on('end', () => {
        resolve({ status: response.statusCode, body: JSON.parse(body) });
      });
    });

    request.on('error', reject);
  });
}

async function startServer(t) {
  const server = createServer(app).listen(0);
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return `http://127.0.0.1:${server.address().port}`;
}

test('GET /api/health responds with an OK status', async (t) => {
  const baseUrl = await startServer(t);
  const response = await getJson(`${baseUrl}/api/health`);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { status: 'ok' });
});

test('unknown routes return a JSON 404 response', async (t) => {
  const baseUrl = await startServer(t);
  const response = await getJson(`${baseUrl}/unknown`);

  assert.equal(response.status, 404);
  assert.deepEqual(response.body, {
    error: 'Not found',
    path: '/unknown'
  });
});
