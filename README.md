# Anime Watchlist API

A REST API for discovering anime and managing personal watchlists. Each anime
has an age-suitability category, and authenticated users can track episodes,
watch status, favorites, and personal ratings.

## Features

- Public anime catalog reads and administrator-only catalog changes
- Account registration, login, and JWT authentication
- Per-user watchlists with ownership checks
- Sequelize models backed by SQLite
- JSON validation errors and consistent HTTP status codes

## Requirements

- Node.js 18.11 or later
- npm

## Run locally

From the project root:

1. Install the project dependencies:

   ```sh
   npm install
   ```

2. Create `.env` from `.env.example` if you do not already have one. Keep the
   `.env` file private; it is ignored by Git. Set `JWT_SECRET` to a long,
   random value. `DB_STORAGE` defaults to
   `database/anime-watchlist.sqlite`.

   PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Create the database tables:

   ```sh
   npm run db:setup
   ```

4. Optionally add sample data:

   ```sh
   npm run db:seed
   ```

   To make seeded users usable for login, set `SEED_DEMO_PASSWORD` in `.env`
   before running the seed command. If unset, seeded accounts receive an
   unknown random password.

5. Start the API:

   ```sh
   npm start
   ```

   The API is available at `http://localhost:3000`. The server verifies its
   database connection before it starts listening.

6. Run the tests:

   ```sh
   npm test
   ```

   Tests use Jest and Supertest with an in-memory SQLite database, so they do
   not read or modify the development database.

## Data model

| Resource | Main fields |
| --- | --- |
| User | `id`, `username`, `email`, `passwordHash`, `role` |
| Anime | `id`, `title`, `genre`, `releaseDate`, `episodeCount`, `description`, `ageSuitability` |
| Watchlist | `id`, `userId`, `animeId`, `status`, `currentEpisode`, `personalRating`, `isFavorite` |

`Watchlist` links users and anime. A user can add a given anime only once.
Deleting a user or anime cascades to its watchlist entries. Passwords are
hashed before storage and are never included in user responses.

## Authentication and access

Register with `POST /api/auth/register` or `POST /api/users`, then log in with
`POST /api/auth/login`. Login returns a JWT that expires after one hour. Send
it on protected routes as:

```http
Authorization: Bearer <token>
```

New accounts always have the `user` role. The API does not provide a way to
promote accounts; an administrator role must be granted through a trusted
database provisioning process. Anime catalog writes and the user directory
require an administrator. Watchlist operations are limited to the owner.

## Endpoints

All request bodies are JSON. IDs in URLs are positive integer IDs. The response
examples below show the normal success shape; timestamps are illustrative.

### Health and authentication

| Method and URL | Required parameters/body | Access | Success response |
| --- | --- | --- | --- |
| `GET /api/health` | None | Public | `200` — `{"status":"ok"}` |
| `POST /api/auth/register` | `username`, `email`, `password` | Public | `201` — created user, without `passwordHash` |
| `POST /api/auth/login` | `email`, `password` | Public | `200` — `{"token":"<jwt>"}` |

### Users

| Method and URL | Required parameters/body | Access | Success response |
| --- | --- | --- | --- |
| `POST /api/users` | `username`, `email`, `password` | Public registration | `201` — created user, without `passwordHash` |
| `GET /api/users` | None | Admin | `200` — array of users |
| `GET /api/users/me` | Bearer token | Authenticated | `200` — current user |
| `GET /api/users/:id` | `id` path parameter | Owner or admin | `200` — user |
| `PUT /api/users/:id` | `id`; one or more of `username`, `email`, `password` | Owner or admin | `200` — updated user |
| `DELETE /api/users/:id` | `id` path parameter | Owner or admin | `204` — empty body |

`PUT` accepts a partial update. A supplied password must be at least 8
characters and at most 72 UTF-8 bytes; it is hashed before storage. The `role`
and `passwordHash` fields cannot be set through these routes.

Example user response:

```json
{
  "id": 1,
  "username": "alex_watches",
  "email": "alex@example.com",
  "role": "user",
  "createdAt": "2026-01-15T12:00:00.000Z",
  "updatedAt": "2026-01-15T12:00:00.000Z"
}
```

### Anime

| Method and URL | Required parameters/body | Access | Success response |
| --- | --- | --- | --- |
| `GET /api/anime` | None | Public | `200` — array of anime |
| `GET /api/anime/:id` | `id` path parameter | Public | `200` — anime |
| `POST /api/anime` | `title`, `genre`, `episodeCount`, `description`, `ageSuitability`; optional `releaseDate` | Admin | `201` — created anime |
| `PUT /api/anime/:id` | `id`; one or more anime fields | Admin | `200` — updated anime |
| `DELETE /api/anime/:id` | `id` path parameter | Admin | `204` — empty body |

Anime fields: `title` and `genre` are strings; `releaseDate` is a `YYYY-MM-DD`
string or `null`; `episodeCount` is a positive integer; `description` is a
string; `ageSuitability` is one of `ALL_AGES`, `7_PLUS`, `10_PLUS`, `13_PLUS`,
`16_PLUS`, or `18_PLUS`. `PUT` accepts a partial update.

Example anime response:

```json
{
  "id": 1,
  "title": "Moonlit Bento Club",
  "genre": "Slice of Life",
  "releaseDate": "2022-04-08",
  "episodeCount": 12,
  "description": "Friends discover new recipes while preparing for their school festival.",
  "ageSuitability": "ALL_AGES",
  "createdAt": "2026-01-15T12:00:00.000Z",
  "updatedAt": "2026-01-15T12:00:00.000Z"
}
```

### Watchlist

| Method and URL | Required parameters/body | Access | Success response |
| --- | --- | --- | --- |
| `GET /api/watchlist` | Bearer token | Authenticated | `200` — current user's entries, each including its anime |
| `GET /api/watchlist/:id` | `id` path parameter and bearer token | Entry owner | `200` — entry including its anime |
| `POST /api/watchlist` | Bearer token and `animeId`; optional `status`, `currentEpisode`, `personalRating`, `isFavorite` | Authenticated | `201` — created entry including its anime |
| `PUT /api/watchlist/:id` | `id`, bearer token, and one or more of `status`, `currentEpisode`, `personalRating`, `isFavorite` | Entry owner | `200` — updated entry |
| `DELETE /api/watchlist/:id` | `id` path parameter and bearer token | Entry owner | `204` — empty body |

`status` is `WANT_TO_WATCH`, `CURRENTLY_WATCHING`, or `FINISHED`.
`currentEpisode` is an integer from zero through the anime's episode count.
`personalRating` is `null` or an integer from 1 to 10. `isFavorite` is a
boolean. Users cannot set `userId`; it is taken from the verified JWT.

### Error responses

Errors are JSON. Validation errors include field details:

```json
{
  "error": "Validation failed.",
  "details": [
    { "field": "episodeCount", "message": "Must be an integer." }
  ]
}
```

| Status | Meaning |
| --- | --- |
| `400` | Invalid JSON, missing fields, invalid types, or failed model validation |
| `401` | Missing, invalid, or expired JWT; invalid login |
| `403` | Authenticated user lacks the required role or ownership |
| `404` | Requested resource does not exist |
| `409` | Duplicate email, username, or watchlist entry |
| `413` | Request body exceeds the configured size limit |
| `503` | Database connection is unavailable |
| `500` | Unexpected server error; internal details are not returned |

## Postman

Published API documentation: [Anime Watchlist API on Postman](https://priscillaemy01-pixel-3469667.postman.co/workspace/fc766f55-0fb1-4504-8a7a-977e89ccadb3/documentation/6D3C6c79a13AeF07a9DF5F31)

Import [`postman/Anime-Watchlist-API.postman_collection.json`](./postman/Anime-Watchlist-API.postman_collection.json)
into Postman. Set the collection's `baseUrl` variable (default
`http://localhost:3000`). Run Register and Login to create a user and receive a
token; the Login request saves it as `userToken`. The collection includes
example requests and saved success responses for each resource operation.
To try administrator-only requests, enter a valid admin JWT in `adminToken`
after promoting an account through trusted database provisioning.
