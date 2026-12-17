const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const animeRoutes = require('./routes/anime');
const { router: userRoutes } = require('./routes/users');
const watchlistRoutes = require('./routes/watchlist');
const errorHandler = require('./middleware/errorHandler');
const notFound = require('./middleware/notFound');
const requestLogger = require('./middleware/requestLogger');

const app = express();

app.use(requestLogger);
app.use(cors());
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/anime', animeRoutes);
app.use('/api/watchlist', watchlistRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
