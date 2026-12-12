const assert = require('node:assert/strict');
const { createServer, get, request } = require('node:http');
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

function postRawJson(url, body) {
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    const req = request({
      hostname: target.hostname,
      port: target.port,
      path: target.pathname,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      agent: false
    }, (response) => {
      let responseBody = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => {
        responseBody += chunk;
      });
      response.on('end', () => {
        resolve({ status: response.statusCode, body: JSON.parse(responseBody) });
      });
    });

    req.on('error', reject);
    req.end(body);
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

test('malformed JSON receives a formatted 400 response', async (t) => {
  const baseUrl = await startServer(t);
  const response = await postRawJson(`${baseUrl}/api/auth/login`, '{"email":');

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, {
    error: 'The request body must contain valid JSON.'
  });
});
