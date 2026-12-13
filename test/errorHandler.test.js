const assert = require('node:assert/strict');
const { ConnectionError } = require('sequelize');
const errorHandler = require('../middleware/errorHandler');

test('database connection errors return a sanitized 503 response', () => {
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

  const log = jest.spyOn(console, 'error').mockImplementation();
  try {
    errorHandler(
      new ConnectionError(new Error('sensitive database connection detail')),
      {},
      response,
      () => {}
    );
  } finally {
    log.mockRestore();
  }

  assert.equal(response.statusCode, 503);
  assert.deepEqual(responseBody, {
    error: 'Database unavailable.',
    message: 'The service is temporarily unable to reach the database.'
  });
  assert.equal(JSON.stringify(responseBody).includes('sensitive'), false);
});
