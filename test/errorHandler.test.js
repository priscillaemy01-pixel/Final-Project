const assert = require('node:assert/strict');
const test = require('node:test');
const { ConnectionError } = require('sequelize');
const errorHandler = require('../middleware/errorHandler');

test('database connection errors return a sanitized 503 response', () => {
  const originalError = console.error;
  let responseBody;
  const response = {
    headersSent: false,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    }
  };

  console.error = () => {};
  try {
    errorHandler(
      new ConnectionError(new Error('sensitive database connection detail')),
      {},
      response,
      () => {}
    );
  } finally {
    console.error = originalError;
  }

  assert.equal(response.statusCode, 503);
  assert.deepEqual(responseBody, {
    error: 'Database unavailable.',
    message: 'The service is temporarily unable to reach the database.'
  });
  assert.equal(JSON.stringify(responseBody).includes('sensitive'), false);
});
