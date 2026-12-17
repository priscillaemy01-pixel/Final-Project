const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../app');
const { Anime, User, Watchlist, sequelize } = require('../database/models');

const samplePassword = 'sample-password-123';

async function registerAndLogin(username, email) {
  const registration = await request(app)
    .post('/api/users')
    .send({ username, email, password: samplePassword })
    .expect(201);
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email, password: samplePassword })
    .expect(200);

  return { user: registration.body, token: login.body.token };
}

async function createAdmin() {
  const user = await User.create({
    username: 'admin_user',
    email: 'admin@example.com',
    passwordHash: 'test-only-hash',
    role: 'admin'
  });

  return {
    user,
    token: jwt.sign({ sub: String(user.id) }, process.env.JWT_SECRET, { expiresIn: '1h' })
  };
}

function createAnime(token, overrides) {
  return request(app)
    .post('/api/anime')
    .set('Authorization', `Bearer ${token}`)
    .send({
      title: 'Sample Series',
      genre: 'Adventure',
      releaseDate: '2024-01-12',
      episodeCount: 12,
      description: 'A sample adventure series.',
      ageSuitability: '10_PLUS',
      ...overrides
    });
}

beforeAll(async () => {
  await sequelize.sync({ force: true });
});

beforeEach(async () => {
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

describe('user endpoints', () => {
  test('registers through the auth endpoint and rejects incorrect login credentials', async () => {
    const registration = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'auth_registered',
        email: 'auth@example.com',
        password: samplePassword
      })
      .expect(201);

    expect(registration.body).not.toHaveProperty('passwordHash');

    await request(app)
      .post('/api/auth/login')
      .send({ email: 'auth@example.com', password: 'incorrect-password' })
      .expect(401);

    await request(app)
      .post('/api/auth/login')
      .send({ email: 'auth@example.com', password: samplePassword })
      .expect(200);
  });

  test('revokes the current JWT on logout and rejects it afterward', async () => {
    const user = await registerAndLogin('alex_watches', 'alex@example.com');
    const authorization = { Authorization: `Bearer ${user.token}` };

    await request(app).get('/api/users/me').set(authorization).expect(200);
    await request(app).post('/api/auth/logout').set(authorization).expect(204);
    await request(app).get('/api/users/me').set(authorization).expect(401);
  });

  test('rejects logout without a valid bearer token', async () => {
    await request(app).post('/api/auth/logout').expect(401);
    await request(app)
      .post('/api/auth/logout')
      .set('Authorization', 'Bearer not-a-jwt')
      .expect(401);
  });

  test('rejects malformed and expired JWTs on protected routes', async () => {
    const user = await registerAndLogin('alex_watches', 'alex@example.com');
    const expiredToken = jwt.sign(
      { sub: String(user.user.id) },
      process.env.JWT_SECRET,
      { expiresIn: -1 }
    );

    await request(app)
      .get('/api/users/me')
      .set('Authorization', 'Bearer not-a-jwt')
      .expect(401);
    await request(app)
      .get('/api/users/me')
      .set('Authorization', `Bearer ${expiredToken}`)
      .expect(401);
  });

  test('registers, reads, updates, and deletes an account safely', async () => {
    const registration = await request(app)
      .post('/api/users')
      .send({ username: 'alex_watches', email: 'alex@example.com', password: samplePassword })
      .expect(201);

    expect(registration.body.role).toBe('user');
    expect(registration.body).not.toHaveProperty('passwordHash');

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alex@example.com', password: samplePassword })
      .expect(200);
    const token = login.body.token;
    const authorization = { Authorization: `Bearer ${token}` };

    await request(app).get('/api/users/me').set(authorization)
      .expect(200)
      .expect(({ body }) => expect(body.id).toBe(registration.body.id));
    await request(app).get('/api/users').set(authorization).expect(403);
    await request(app).get(`/api/users/${registration.body.id}`).set(authorization).expect(200);

    const updated = await request(app)
      .put(`/api/users/${registration.body.id}`)
      .set(authorization)
      .send({ username: 'alex_updated' })
      .expect(200);
    expect(updated.body.username).toBe('alex_updated');
    expect(updated.body).not.toHaveProperty('passwordHash');

    await request(app)
      .delete(`/api/users/${registration.body.id}`)
      .set(authorization)
      .expect(204);
    await request(app).get('/api/users/me').set(authorization).expect(401);
  });

  test('rejects invalid registration and prevents users from reading other accounts', async () => {
    await request(app)
      .post('/api/users')
      .send({ username: 'a', email: 'bad-email', password: 'short' })
      .expect(400);

    await request(app)
      .post('/api/users')
      .send({
        username: 'alex_watches',
        email: 'alex@example.com',
        password: samplePassword,
        role: 'admin'
      })
      .expect(400);

    const first = await registerAndLogin('alex_watches', 'alex@example.com');
    const second = await registerAndLogin('jordan_watches', 'jordan@example.com');
    await request(app)
      .get(`/api/users/${first.user.id}`)
      .set('Authorization', `Bearer ${second.token}`)
      .expect(403);

    await request(app)
      .put(`/api/users/${first.user.id}`)
      .set('Authorization', `Bearer ${first.token}`)
      .send({ email: 'jordan@example.com' })
      .expect(409);
  });

  test('allows administrators to list users without exposing password hashes', async () => {
    await registerAndLogin('alex_watches', 'alex@example.com');
    const admin = await createAdmin();

    const response = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(200);

    expect(response.body).toHaveLength(2);
    expect(response.body.every((user) => !Object.hasOwn(user, 'passwordHash'))).toBe(true);
  });
});

describe('anime endpoints', () => {
  test('lists, retrieves, creates, updates, and deletes anime', async () => {
    await request(app).get('/api/anime').expect(200, []);
    await request(app).get('/api/anime/999').expect(404);
    await request(app).get('/api/anime/not-an-id').expect(400);

    const user = await registerAndLogin('alex_watches', 'alex@example.com');
    await createAnime(user.token).expect(403);
    const admin = await createAdmin();

    await createAnime(admin.token, { episodeCount: '12' }).expect(400);
    await createAnime(admin.token, { ageSuitability: undefined }).expect(400);

    const created = await createAnime(admin.token).expect(201);
    const id = created.body.id;
    expect(created.body.title).toBe('Sample Series');

    const allAnime = await request(app).get('/api/anime').expect(200);
    expect(allAnime.body).toHaveLength(1);
    await request(app).get(`/api/anime/${id}`).expect(200);

    const updated = await request(app)
      .put(`/api/anime/${id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ title: 'Updated Series', releaseDate: '2024' })
      .expect(200);
    expect(updated.body.title).toBe('Updated Series');
    expect(updated.body.releaseDate).toBe('2024');

    await request(app)
      .put(`/api/anime/${id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ episodeCount: 0 })
      .expect(400);

    await request(app)
      .delete(`/api/anime/${id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(204);
    await request(app).get(`/api/anime/${id}`).expect(404);
    await request(app)
      .delete(`/api/anime/${id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(404);
  });
});

describe('watchlist endpoints', () => {
  test('creates, reads, updates, and deletes entries for their owner only', async () => {
    const owner = await registerAndLogin('alex_watches', 'alex@example.com');
    const otherUser = await registerAndLogin('jordan_watches', 'jordan@example.com');
    const admin = await createAdmin();
    const anime = await createAnime(admin.token).expect(201);
    const animeId = anime.body.id;
    const ownerAuthorization = { Authorization: `Bearer ${owner.token}` };
    const otherAuthorization = { Authorization: `Bearer ${otherUser.token}` };

    await request(app).get('/api/watchlist').expect(401);
    await request(app).get('/api/watchlist').set(ownerAuthorization).expect(200, []);
    await request(app)
      .post('/api/watchlist')
      .set(ownerAuthorization)
      .send({ animeId: 999 })
      .expect(404);
    await request(app)
      .post('/api/watchlist')
      .set(ownerAuthorization)
      .send({ animeId, currentEpisode: '2' })
      .expect(400);

    const created = await request(app)
      .post('/api/watchlist')
      .set(ownerAuthorization)
      .send({
        animeId,
        status: 'CURRENTLY_WATCHING',
        currentEpisode: 2,
        isFavorite: true
      })
      .expect(201);
    const id = created.body.id;

    expect(created.body.anime.id).toBe(animeId);
    await request(app).get('/api/watchlist').set(ownerAuthorization).expect(200);
    await request(app).get(`/api/watchlist/${id}`).set(ownerAuthorization).expect(200);
    await request(app)
      .post('/api/watchlist')
      .set(ownerAuthorization)
      .send({ animeId })
      .expect(409);

    await request(app).get(`/api/watchlist/${id}`).set(otherAuthorization).expect(403);
    await request(app)
      .put(`/api/watchlist/${id}`)
      .set(otherAuthorization)
      .send({ personalRating: 10 })
      .expect(403);
    await request(app)
      .delete(`/api/watchlist/${id}`)
      .set(otherAuthorization)
      .expect(403);

    const updated = await request(app)
      .put(`/api/watchlist/${id}`)
      .set(ownerAuthorization)
      .send({ currentEpisode: 12, status: 'FINISHED', personalRating: 9 })
      .expect(200);
    expect(updated.body.personalRating).toBe(9);

    await request(app)
      .put(`/api/watchlist/${id}`)
      .set(ownerAuthorization)
      .send({ personalRating: 11 })
      .expect(400);
    await request(app)
      .put(`/api/watchlist/${id}`)
      .set(ownerAuthorization)
      .send({ currentEpisode: 13 })
      .expect(400);

    await request(app)
      .delete(`/api/watchlist/${id}`)
      .set(ownerAuthorization)
      .expect(204);
    await request(app).get(`/api/watchlist/${id}`).set(ownerAuthorization).expect(404);
    expect(await Watchlist.count()).toBe(0);
    expect(await Anime.count()).toBe(1);
  });
});
