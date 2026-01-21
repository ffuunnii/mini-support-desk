# Mini Support Desk Backend (PostgreSQL + Swagger)

This repository contains **two equivalent backend implementations** for the same REST API:

- **.NET 8** (ASP.NET Core Minimal API + EF Core + Swashbuckle)
- **Java 21** (Spring Boot + JPA + Flyway + springdoc-openapi)

Both run against **PostgreSQL** and are designed to be started locally via Docker, so a Frontend developer can build the UI against a stable API.

## Quick start

### Option A: Run the .NET backend
```bash
docker compose --profile dotnet up --build
```

### Option B: Run the Java backend
```bash
docker compose --profile java up --build
```

The API will be available on:
- Base URL: `http://localhost:8080`
- Swagger UI:
  - .NET: `http://localhost:8080/swagger`
  - Java: `http://localhost:8080/swagger`

> Both implementations expose the same endpoints and response shapes.

## Authentication

All non-swagger endpoints require a bearer token:

- Header: `Authorization: Bearer dev-token`

You can change the token via env var:
- `AUTH_BEARER_TOKEN`

## Key API features (for FE test)

- **Server-side** pagination + filtering + search + sorting on `GET /tickets`
- **ETag** on `GET /tickets/{id}` (returned as `ETag: "v1"`, `ETag: "v2"`, ...)
- **Concurrency control** on `PATCH /tickets/{id}/status` via `If-Match` header
  - wrong ETag -> `412 PRECONDITION_FAILED`

## Endpoints

- `GET /tickets?page=1&pageSize=10&status=OPEN&priority=HIGH&q=login&sort=createdAt:desc`
- `POST /tickets`
- `GET /tickets/{ticketId}` (returns `ETag`)
- `PATCH /tickets/{ticketId}/status` (requires `If-Match`)
- `GET /tickets/{ticketId}/comments`
- `POST /tickets/{ticketId}/comments`

## Database

Postgres is started by Docker Compose:
- host: `localhost`
- port: `5432`
- db/user/password: `supportdesk`

Data is auto-seeded on first run (about 60 tickets + some comments).

## Development notes

- CORS is open (`*`) to make local FE development easy.
- `ETag` header is exposed so browsers can read it.
