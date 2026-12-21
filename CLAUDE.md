# mediateka-api

REST API for a personal list of books, movies, series and games. Express 5, Prisma 7 + SQLite, Zod 4, TypeScript run directly by Node 24 (no build step).

## Docs

- `PRD.md`: product, users, business rules and open questions. Read it before you change how media items, auth or sessions behave, and when a task touches a rule it lists as open.
- `ROADMAP.md`: planned tasks in priority order. Read it when you pick the next task or plan new work.
- `specs/`: one spec per feature: goal, done criteria, edge cases, scope, open questions. Read the feature's spec before you plan, build or review that feature.
- `docs/openapi.yaml`: the OpenAPI description of every endpoint, shown at `/docs`. Read it before you change an endpoint, and update it in the same change.

## Checks

Run all four before you report a change:

- `npm run lint`
- `npm run typecheck`
- `npm run format:check` (Prettier also checks Markdown, including this file)
- `npm test` (deletes and recreates only the test database `test.db`; `dev.db` is not touched)

## Reuse before you write new code

- Request validation: `validate({ body, query, params })` in `src/middleware/validate.ts`. The parsed body replaces `req.body`; parsed query and params go to `res.locals.query` and `res.locals.params`. Read them from `res.locals`, typed as in `src/media/media.controller.ts:11-12`.
- Current user: put `authenticate` on the router (`src/media/media.router.ts:14`), then call `getAuthUser(res)` in the controller (`src/middleware/authenticate.ts`).
- Session cookie: `setSessionCookie`, `clearSessionCookie`, `readSessionToken` in `src/middleware/authenticate.ts`.
- Token hashing: `hashToken` in `src/helpers/hash-token.ts`.
- Status, rating and `completedAt`: always go through `applyCompletionRule` in `src/media/completion-rule.ts`.
- Media response fields: `mediaSelect` and the 404 message `MEDIA_NOT_FOUND` in `src/media/media.service.ts`.
- Errors: throw `createError(status, message)` from `http-errors`; `src/middleware/error-handler.ts` turns it into `{ message }`. A domain rule that must look like a validation error throws a `ZodError` with a `path`, as `completion-rule.ts:24-30` does.
- Schemas: extend the existing ones in `src/media/media.schema.ts` and `src/auth/auth.schema.ts` (`ratingSchema`, `mediaTypeSchema`, `mediaStatusSchema`, `mediaIdParamsSchema`). Build enum schemas from the Prisma enums in `generated/prisma/enums.ts`.

## Traps

- When you add or change an endpoint, update `docs/openapi.yaml` in the same change. Nothing checks that they match.
- Every media query filters by `userId` (`where: { id, userId }`). Another user's item returns 404, never 403.
- Imports use `.ts` extensions. `erasableSyntaxOnly` forbids TS `enum`, `namespace` and parameter properties.
- `generated/prisma` is gitignored. After a schema change, run `npx prisma generate`, or the typecheck fails on missing imports.
- Request bodies use `z.strictObject`, so unknown fields return 400. The list query uses `z.object` and ignores unknown params.
- Express 5 forwards errors from async handlers. Controllers have no try/catch.
- `npm run db:reset` wipes `dev.db` with `--force`. Ask the user before you run it. `npm test` touches only `test.db`, so you can run it without asking.
- The DB has no CHECK constraints. The rating range and the status/rating/`completedAt` link exist only in Zod and `applyCompletionRule`.
