function errorHandler(error, res) {
  console.error(error);
  if (!res.headersSent) {
    res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'Internal server error' }));
  } else {
    res.destroy(error);
  }
}

module.exports = errorHandler;
