const {
  ConnectionError,
  ForeignKeyConstraintError,
  UniqueConstraintError,
  ValidationError
} = require('sequelize');

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof ConnectionError) {
    console.error('Database connection error:', error);
    return res.status(503).json({
      error: 'Database unavailable.',
      message: 'The service is temporarily unable to reach the database.'
    });
  }

  if (error instanceof UniqueConstraintError) {
    return res.status(409).json({ error: 'A resource with that value already exists.' });
  }

  if (error instanceof ForeignKeyConstraintError) {
    return res.status(400).json({
      error: 'A referenced resource does not exist.'
    });
  }

  if (error instanceof ValidationError) {
    return res.status(400).json({
      error: 'Validation failed.',
      details: (error.errors || []).map(({ path, message }) => ({ field: path, message }))
    });
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'The request body must contain valid JSON.' });
  }

  if (error.type === 'entity.too.large') {
    return res.status(413).json({ error: 'The request body is too large.' });
  }

  console.error(error);
  return res.status(500).json({ error: 'Internal server error.' });
}

module.exports = errorHandler;
