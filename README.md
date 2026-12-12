# Anime Watchlist API

Starter structure for the Anime Watchlist API.

## Project structure

```text
database/       Sequelize connection, models, and database setup
database/models User, Anime, and Watchlist models
middleware/     HTTP middleware helpers
routes/         API route modules
test/           Automated tests
app.js          HTTP application handler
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

The starter API uses Node.js built-ins and includes `GET /api/health`.
The `routes/` folder is ready for auth, anime, and watchlist route modules.
`.env` is ignored by Git; `.env.example` documents variables to configure as
the application features are implemented.
