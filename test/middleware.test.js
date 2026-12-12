const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const test = require('node:test');
const requestLogger = require('../middleware/requestLogger');

test('request logger records method, path, status, and duration only', () => {
  const req = {
    method: 'GET',
    path: '/api/anime',
    headers: { authorization: 'Bearer do-not-log' },
    body: { password: 'do-not-log' }
  };
  const res = new EventEmitter();
  res.statusCode = 200;
  const logs = [];
  const originalLog = console.log;
  let nextCalled = false;

  console.log = (message) => logs.push(message);
  try {
    requestLogger(req, res, () => {
      nextCalled = true;
    });
    res.emit('finish');
  } finally {
    console.log = originalLog;
  }

  assert.equal(nextCalled, true);
  assert.equal(logs.length, 1);
  const entry = JSON.parse(logs[0]);
  assert.equal(entry.method, 'GET');
  assert.equal(entry.path, '/api/anime');
  assert.equal(entry.status, 200);
  assert.equal(Number.isInteger(entry.durationMs), true);
  assert.equal(logs[0].includes('do-not-log'), false);
});
