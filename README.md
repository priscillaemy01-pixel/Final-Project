# Anime Watchlist API

A JSON REST API for browsing an anime catalog and maintaining private,
per-account watchlists. Users can track watch status, episode progress,
favorites, and personal ratings. The service uses Express, Sequelize, and
SQLite, with bcrypt password hashing, JWT bearer authentication, role-based
authorization, and token-revoking logout.

## Features

- Public anime catalog reads and administrator-only catalog changes
- Account registration, login, JWT authentication, and token-revoking logout
- User and administrator roles, owner-scoped account and watchlist access
- Per-user watchlists with status, episode progress, favorites, and ratings
- Sequelize models backed by SQLite
- Request validation, structured JSON errors, and consistent HTTP status codes
- Cross-origin requests enabled for browser-based clients

## Deployed API

- **Source code:** https://github.com/priscillaemy01-pixel/Final-Project
- **Base URL:** https://final-project-2-qcue.onrender.com
- **Health check:** https://final-project-2-qcue.onrender.com/api/health
  - Returns `{"status":"ok"}` when the API is running.

## Requirements

- Node.js 20.17 or later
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

5. To import the 100-title catalog into the `anime` table, run:

   ```sh
   npm run db:import-anime
   ```

   This import is safe to rerun: matching catalog records are skipped, while
   repeated titles with different genres or age categories are retained.

6. To add the first five anime to every existing user's watchlist, run:

   ```sh
   npm run db:populate-watchlists
   ```

   New entries use `CURRENTLY_WATCHING`, start at episode 1, receive a random
   personal rating from 1 to 10, and are not marked as favorites. The command
   is safe to rerun: it does not duplicate entries, preserves existing
   ratings, and assigns random ratings only where a rating is missing.

7. Start the API:

   ```sh
   npm start
   ```

   The API is available at `http://localhost:3000`. The server verifies its
   database connection before it starts listening.

8. Run the tests:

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
| Revoked token | SHA-256 token hash and token expiry |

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

Call `POST /api/auth/logout` with that bearer token to revoke it immediately.
The API stores only a SHA-256 hash of the revoked token. Reuse of that token
returns `401`; other active tokens belonging to the account are unaffected.

| Role | Permissions |
| --- | --- |
| `user` | Read the public anime catalog; manage their own account and watchlist |
| `admin` | All user permissions; create, update, and delete anime; list users; manage any user's account |

New accounts always receive the `user` role. The API does not provide a
role-change endpoint; an administrator role must be granted through a trusted
database provisioning process. A user's watchlist is always scoped to the
authenticated account, including for administrators.

## CORS

The API uses the `cors` middleware with its default settings. This permits
cross-origin browser requests from any origin and supports preflight requests.
For production deployments with a known frontend, restrict the allowed origin
instead of leaving the default open policy.

## Endpoints

All request bodies are JSON and should use `Content-Type: application/json`.
IDs in URLs are positive integer IDs. Protected endpoints require the
`Authorization: Bearer <token>` header. The response examples below show the
normal success shape; timestamps are illustrative. `204` responses have no
response body.

Registration requires a username (3–30 characters), valid email address, and
password (at least 8 characters and no more than 72 UTF-8 bytes). Passwords are
hashed with bcrypt. Usernames and email addresses must be unique.

### Health and authentication

| Method and URL | Required parameters/body | Access | Success response |
| --- | --- | --- | --- |
| `GET /api/health` | None | Public | `200` — `{"status":"ok"}` |
| `POST /api/auth/register` | `username`, `email`, `password` | Public | `201` — created user, without `passwordHash` |
| `POST /api/auth/login` | `email`, `password` | Public | `200` — `{"token":"<jwt>"}` |
| `POST /api/auth/logout` | Bearer token | Authenticated | `204` — token revoked, empty body |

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
`GET`, `PUT`, and `DELETE /api/users/:id` require the account owner or an
administrator. `GET /api/users` is administrator-only. Registration is public
and always creates a regular user.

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

Anime fields: `title` and `genre` are strings; `releaseDate` may be a
four-digit year (`YYYY`), a full `YYYY-MM-DD` date, or `null`; `episodeCount`
is a positive integer; `description` is a string; `ageSuitability` is one of
`ALL_AGES`, `7_PLUS`, `10_PLUS`, `13_PLUS`, `16_PLUS`, or `18_PLUS`. `PUT`
accepts a partial update. Catalog reads are public; all catalog writes require
an administrator bearer token.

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
Every watchlist read, create, update, and delete requires authentication, and
users can only access entries they own.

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
`http://localhost:3000`). Run **Register** once for a new account, then **Login
as user**; the request saves the JWT as `userToken`. Use **Logout user** to
revoke it and clear the collection variable.

The collection has example request bodies and saved success responses for all
resource operations, including CRUD methods, plus example bearer-token
configuration for protected routes. To create the supplied 100-title catalog,
select only the **Bulk anime import** folder in Collection Runner and select
[`postman/anime-catalog.csv`](./postman/anime-catalog.csv) as the Runner data
file. Its **Bulk import catalog (Collection Runner)** request sends 100
authenticated `POST /api/anime` requests; run it only
once, since repeated titles are intentionally retained and running it again
will create additional records. Defaults are 12 episodes for series, 1 for
movies, generic title/genre descriptions, and age ratings mapped to the
configured suitability enum. `releaseDate` values contain only the
approximate original Japanese release year (`YYYY`), with no month or day.

For a local database import without using Postman, run `npm run db:import-anime`
from the project root instead. Use either the database import command or the
Collection Runner, not both. The database importer updates existing matching
records with the release dates and corrected episode counts, and skips them
when rerun.

Regular users cannot run the admin-only requests. To use them, provision an
administrator through a trusted database process, then use **Login as
administrator** to populate `adminToken`.
