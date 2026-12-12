const {
  ForeignKeyConstraintError,
  UniqueConstraintError,
  ValidationError
} = require('sequelize');

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof UniqueConstraintError) {
    return res.status(409).json({ error: 'A resource with that value already exists.' });
  }

  if (error instanceof ValidationError || error instanceof ForeignKeyConstraintError) {
    return res.status(400).json({
      error: 'Validation failed.',
      details: error.errors ? error.errors.map(({ path, message }) => ({ field: path, message })) : []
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
