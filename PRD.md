# Mediateka: product requirements

## Product

Mediateka is a REST API for a personal media list. There is no frontend. All data in this learning project is fictional.

## Users

Each user is one person who keeps a personal list of books, movies, series and games. Users never see each other's items.

## Features

- Account: register with email and password, log in, log out, get the current user. A session cookie keeps the user logged in.
- Media items: create, read, update and delete items in the user's own list.
- List: paginated list of the user's items, filterable by status and type, sorted newest first or by rating.

## Business rules

### Items

- An item has a title, a type, a status, a rating and a completion date.
- Title: trimmed text, 1-100 characters.
- Type: `book`, `movie`, `series` or `game`.
- Status: `planned`, `in_progress` or `completed`. A new item is `planned` unless the request says otherwise.

### Rating and completion

- A rating is a whole number from 1 to 5.
- Only completed items have a rating. A rating sent for an item that is not completed is rejected with 400.
- Every completed item must have a rating. The code does not enforce this yet: an item can become completed without a rating (`src/media/completion-rule.ts:43`).
- When an item becomes completed, its completion date is set to the current time.
- When an item stays completed, it keeps its completion date and its rating, unless a new rating is sent.
- When an item leaves completed, its rating and completion date are cleared.

### Privacy

- A user can see, change and delete only their own items. Another user's item looks like it does not exist (404).

### Accounts and sessions

- Email is unique and stored in lowercase. A taken email returns 409.
- A password has at least 8 characters.
- A session lasts 7 days. Logout deletes the current session.
- Deleting a user deletes their sessions and items.

### List

- Filters: `status` and `type`, one value each. Both filters can be used together.
- Default order: by creation time, newest first.
- Rating sort: `sort=rating_desc` (highest first) or `sort=rating_asc` (lowest first). Items without a rating come last in both directions. Items with the same rating, and items without a rating, are ordered newest first.
- An unknown or empty value of `status`, `type` or `sort`, or one of these parameters sent more than once, returns 400.
- Unknown query parameters are ignored.
- Page size: 1-100, default 20.

## Open questions

- Duplicates: can one user have two items with the same title and the same type?
- Removing a rating: can a completed item have its rating removed while it stays completed?
- Completion date: can the client set the completion date, for example a past date?
- Changing type: can a user change the type of an existing item?
- List features: search by title, sort orders other than by rating, filtering by several types at once, rejecting unknown query parameters?
- Sessions: how many sessions per user, a limit on login attempts, should logout require a valid session?
