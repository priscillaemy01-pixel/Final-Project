const { performance } = require('node:perf_hooks');

function requestLogger(req, res, next) {
  const startedAt = performance.now();

  res.on('finish', () => {
    const durationMs = Math.round(performance.now() - startedAt);
    console.log(JSON.stringify({
      method: req.method,
      path: req.path,
      status: res.statusCode,
      durationMs
    }));
  });

  next();
}

module.exports = requestLogger;
