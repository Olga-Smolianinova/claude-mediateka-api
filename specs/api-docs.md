# API documentation

ROADMAP task: an OpenAPI description in `docs/openapi.yaml` and a Swagger UI page; when an endpoint changes, update the description together with the code.

## Goal

A person or a tool can learn every endpoint of the API from one description, without reading the code. A person can browse that description as a page in the browser and send real requests from it.

## Done when

- `docs/openapi.yaml` describes every endpoint behind the features in `PRD.md`: register, log in, log out, get the current user, and create, read, update, delete and list media items.
- The rules the description states for each endpoint match the business rules in `PRD.md`: fields, allowed values, defaults and limits.
- The description states what the API does today. It does not mention the open questions from `PRD.md`.
- The description states the rating as a whole number from 1 to 5 that only completed items have.
- For each endpoint, the description lists every error status the endpoint returns (400, 401, 404, 409, where they apply) and the error body: `{ message }`, plus `errors` with the messages per field for a 400.
- The description marks every endpoint that needs a session, with the hint to run `POST /auth/login` first.
- `GET /docs` returns the Swagger UI page, and the page shows the content of `docs/openapi.yaml`.
- `GET /docs/openapi.yaml` returns the content of `docs/openapi.yaml` as YAML text.
- Both addresses respond without a session cookie.
- Both addresses respond in every environment: `development`, `test` and `production`.
- From the page, a user can send a real request to every endpoint. After `POST /auth/login` on the page, requests to endpoints that need a session succeed; the user does not enter a token.
- Every later change to an endpoint changes `docs/openapi.yaml` in the same change.

## Edge cases

- A request to `/docs` or `/docs/openapi.yaml` with an expired or unknown session cookie gets the same response as a request without a cookie.
- `GET /docs/` with a trailing slash returns the same page as `GET /docs`.
- `GET /docs/swagger-ui.css` and `GET /docs/swagger-ui-bundle.js` return the files the page needs. Any other path under `/docs/`, such as `/docs/unknown`, returns 404 with `{ "message": "Route not found" }`, like any other unknown route.

## Out of scope

- Changes to the behavior of any existing endpoint.
- An automated check that the description matches the endpoints. The description is kept up to date by hand.

## Open questions

None.
