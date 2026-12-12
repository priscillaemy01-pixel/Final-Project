# Anime Watchlist API

Starter structure for the Anime Watchlist API.

## Project structure

```text
database/       Sequelize connection, models, and database setup
database/models User, Anime, and Watchlist models
middleware/     HTTP middleware helpers
routes/         API route modules
test/           Automated tests
app.js          Express application
server.js       Server entry point
```

## Database setup

The Sequelize models define `User`, `Anime`, and `Watchlist`. Each user and
anime can have many watchlist entries, and deleting a user or anime removes its
related entries. A user can only add each anime to their watchlist once.

Copy `.env.example` to `.env` if you want to configure `DB_STORAGE`; otherwise,
the SQLite database is created at `database/anime-watchlist.sqlite`.

Initialize the database tables with:

```sh
npm run db:setup
```

The setup uses `sequelize.sync()` without `force`, so it does not drop existing
tables. Use migrations for future schema changes that need to alter existing
data.

Populate the database with sample users, anime, and related watchlist entries
with:

```sh
npm run db:seed
```

The seed command is safe to rerun: it adds missing sample records without
overwriting existing accounts or watchlist progress. To make the sample users
login-capable in a local environment, set `SEED_DEMO_PASSWORD` in `.env` before
seeding. If it is unset, the script uses a random password that is not printed
or stored in the repository.

## Getting started

1. Start the server with `npm start`.
2. Run tests with `npm test`.

The Express API includes `GET /api/health`.
Requests are logged as JSON with the method, path, status, and response time.
Authorization headers and request bodies are not logged.
`.env` is ignored by Git; `.env.example` documents variables to configure as
the application features are implemented.

## API routes

| Method | Route | Access |
| --- | --- | --- |
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/anime` | Public |
| GET | `/api/anime/:id` | Public |
| POST | `/api/anime` | Admin |
| PUT, DELETE | `/api/anime/:id` | Admin |
| POST | `/api/users` | Public registration |
| GET | `/api/users` | Admin |
| GET | `/api/users/me` | Authenticated |
| GET, PUT, DELETE | `/api/users/:id` | Owner or admin |
| GET | `/api/watchlist` and `/api/watchlist/:id` | Authenticated owner |
| POST | `/api/watchlist` | Authenticated |
| PUT, DELETE | `/api/watchlist/:id` | Entry owner |

Send JWTs as `Authorization: Bearer <token>`. New registrations always receive
the `user` role; promote administrator accounts through a trusted database
setup process. Successful creates return `201`, updates return `200`, deletes
return `204`, and missing resources return `404`.

## Error responses

Errors use JSON responses. Invalid input returns `400` with field details,
missing resources return `404`, duplicate resources return `409`, missing or
invalid authentication returns `401`, and insufficient permissions return
`403`. Database connection failures return `503`; unexpected server failures
return a generic `500` response without exposing internal details. The server
checks the database connection before listening.
