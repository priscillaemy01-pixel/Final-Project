# Anime Watchlist API

Starter structure for the Anime Watchlist API.

## Project structure

```text
database/       SQLite setup and database access
middleware/     HTTP middleware helpers
routes/         API route modules
test/           Automated tests
app.js          HTTP application handler
server.js       Server entry point
```

## Getting started

1. Start the server with `npm start`.
2. Run tests with `npm test`.

The starter API uses Node.js built-ins and includes `GET /api/health`.
The `routes/` folder is ready for auth, anime, and watchlist route modules.
`.env` is ignored by Git; `.env.example` documents variables to configure as
the application features are implemented.
