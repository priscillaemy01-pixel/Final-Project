const { createServer } = require('node:http');
const app = require('./app');

const port = Number(process.env.PORT) || 3000;

createServer(app).listen(port, () => {
  console.log(`Anime Watchlist API listening on port ${port}`);
});
