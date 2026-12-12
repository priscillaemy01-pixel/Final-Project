function notFound(req, res) {
  const body = JSON.stringify({
    error: 'Not found',
    path: req.url
  });

  res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(body);
}

module.exports = notFound;
