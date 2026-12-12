process.env.DB_STORAGE = ':memory:';
process.env.JWT_SECRET = 'test-secret-with-enough-entropy';

const assert = require('node:assert/strict');
const { request } = require('node:http');
const { after, before, test } = require('node:test');
const app = require('../app');
const { sequelize, User } = require('../database/models');

let server;
let baseUrl;

function send(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const headers = {};
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const requestOptions = {
      hostname: url.hostname,
      port: url.port,
      path: `${url.pathname}${url.search}`,
      method,
      headers,
      agent: false
    };
    const req = request(requestOptions, (res) => {
      let responseBody = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        responseBody += chunk;
      });
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          body: responseBody ? JSON.parse(responseBody) : null
        });
      });
    });

    req.on('error', reject);
    if (body !== undefined) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function register(username, email, extraFields) {
  return send('POST', '/api/users', {
    username,
    email,
    password: 'sample-password-123',
    ...extraFields
  });
}

async function login(email) {
  return send('POST', '/api/auth/login', {
    email,
    password: 'sample-password-123'
  });
}

before(async () => {
  await sequelize.sync({ force: true });
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await sequelize.close();
});

test('resource endpoints validate input, enforce access, and return REST status codes', async () => {
  const registration = await register('alex_watches', 'alex@example.com');
  assert.equal(registration.status, 201);
  assert.equal(registration.body.role, 'user');
  assert.equal(Object.hasOwn(registration.body, 'passwordHash'), false);

  const userLogin = await login('alex@example.com');
  assert.equal(userLogin.status, 200);
  const userToken = userLogin.body.token;

  assert.equal((await send('GET', '/api/users/me', undefined, userToken)).status, 200);
  assert.equal((await send('GET', '/api/users', undefined, userToken)).status, 403);
  assert.equal((await send('GET', `/api/users/${registration.body.id}`, undefined, userToken)).status, 200);
  assert.equal((await send('POST', '/api/anime', {}, userToken)).status, 403);
  assert.equal((await send('POST', '/api/anime', {})).status, 401);
  assert.equal((await register('role_test', 'role@example.com', { role: 'admin' })).status, 400);

  const adminRegistration = await register('admin_user', 'admin@example.com');
  const adminUser = await User.findByPk(adminRegistration.body.id);
  await adminUser.update({ role: 'admin' });
  const adminLogin = await login('admin@example.com');
  const adminToken = adminLogin.body.token;

  const invalidAnime = await send('POST', '/api/anime', {
    title: 'Invalid Sample',
    genre: 'Adventure',
    episodeCount: '12',
    description: 'A sample adventure series.',
    ageSuitability: '10_PLUS'
  }, adminToken);
  assert.equal(invalidAnime.status, 400);
  assert.equal(invalidAnime.body.details[0].field, 'episodeCount');
  const invalidAnimeValue = await send('POST', '/api/anime', {
    title: 'Invalid Count',
    genre: 'Adventure',
    episodeCount: 0,
    description: 'A sample adventure series.',
    ageSuitability: '10_PLUS'
  }, adminToken);
  assert.equal(invalidAnimeValue.status, 400);
  assert.equal(invalidAnimeValue.body.error, 'Validation failed.');

  const animeResponse = await send('POST', '/api/anime', {
    title: 'Sample Series',
    genre: 'Adventure',
    releaseDate: '2024-01-12',
    episodeCount: 12,
    description: 'A sample adventure series.',
    ageSuitability: '10_PLUS'
  }, adminToken);
  assert.equal(animeResponse.status, 201);
  const animeId = animeResponse.body.id;
  assert.equal((await send('GET', '/api/anime')).status, 200);
  assert.equal((await send('GET', `/api/anime/${animeId}`)).status, 200);
  assert.equal((await send('POST', '/api/watchlist', {
    animeId,
    currentEpisode: '2'
  }, userToken)).status, 400);

  const watchlistResponse = await send('POST', '/api/watchlist', {
    animeId,
    status: 'CURRENTLY_WATCHING',
    currentEpisode: 2,
    isFavorite: true
  }, userToken);
  assert.equal(watchlistResponse.status, 201);
  const watchlistId = watchlistResponse.body.id;
  assert.equal(watchlistResponse.body.anime.id, animeId);
  assert.equal((await send('GET', '/api/watchlist', undefined, userToken)).body.length, 1);
  assert.equal((await send('GET', `/api/watchlist/${watchlistId}`, undefined, userToken)).status, 200);
  assert.equal((await send('POST', '/api/watchlist', { animeId }, userToken)).status, 409);

  const secondRegistration = await register('jordan_watches', 'jordan@example.com');
  const secondLogin = await login('jordan@example.com');
  const secondToken = secondLogin.body.token;
  assert.equal((await send('GET', `/api/watchlist/${watchlistId}`, undefined, secondToken)).status, 403);
  assert.equal((await send('PUT', `/api/watchlist/${watchlistId}`, { personalRating: 10 }, secondToken)).status, 403);
  assert.equal((await send('DELETE', `/api/watchlist/${watchlistId}`, undefined, secondToken)).status, 403);

  const progressUpdate = await send('PUT', `/api/watchlist/${watchlistId}`, {
    currentEpisode: 12,
    status: 'FINISHED',
    personalRating: 9
  }, userToken);
  assert.equal(progressUpdate.status, 200);
  assert.equal((await send('PUT', `/api/watchlist/${watchlistId}`, { currentEpisode: 13 }, userToken)).status, 400);

  assert.equal((await send('PUT', `/api/anime/${animeId}`, { title: 'Updated Sample Series' }, adminToken)).status, 200);
  assert.equal((await send('GET', '/api/users', undefined, adminToken)).body.length, 3);
  assert.equal((await send('PUT', `/api/users/${registration.body.id}`, { username: 'alex_updated' }, userToken)).status, 200);
  assert.equal((await send('DELETE', `/api/watchlist/${watchlistId}`, undefined, userToken)).status, 204);
  assert.equal((await send('DELETE', `/api/anime/${animeId}`, undefined, adminToken)).status, 204);
  assert.equal((await send('GET', `/api/anime/${animeId}`)).status, 404);
  assert.equal((await send('DELETE', `/api/users/${registration.body.id}`, undefined, userToken)).status, 204);
  assert.equal((await send('GET', '/api/users/me', undefined, userToken)).status, 401);

  assert.equal((await send('DELETE', `/api/users/${secondRegistration.body.id}`, undefined, adminToken)).status, 204);
});
