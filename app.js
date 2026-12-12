const errorHandler = require('./middleware/errorHandler');
const notFound = require('./middleware/notFound');

function sendJson(res, statusCode, body) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

function app(req, res) {
  try {
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'GET' && url.pathname === '/api/health') {
      return sendJson(res, 200, { status: 'ok' });
    }

    return notFound(req, res);
  } catch (error) {
    return errorHandler(error, res);
  }
}

module.exports = app;
