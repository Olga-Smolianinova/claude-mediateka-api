# Filter the list by type

ROADMAP task: Filter the list by type.

## Goal

A user can see only the items of one type in their list: only books, only movies, only series or only games. The list keeps all types when the user does not ask for a type filter.

## Done when

- Without the `type` query parameter, the list holds items of all types, as before.
- `type=book`, `type=movie`, `type=series` or `type=game` returns only the user's items of that type.
- `type` works together with the `status` filter: the list holds only items that have both that type and that status.
- `type` works together with `sort=rating_desc` and `sort=rating_asc`: the filtered list is sorted as the unfiltered list is.
- `totalItems` and `totalPages` count only the items that match the filter.
- Pagination works as before: `page` and `perPage` select a page of the filtered list, so each matching item appears on exactly one page.
- The values of `type` are case-sensitive. A value in another case, such as `type=Book` or `type=BOOK`, returns 400.
- An unknown value, such as `type=comic`, returns 400 with the same error body as an unknown `status` value.
- An empty value, `type=`, returns 400 with the same error body as an unknown `status` value.
- A value with spaces around it, such as `type=%20book` or `type=book%20`, returns 400 with the same error body as an unknown `status` value.
- `type` sent more than once in one request returns 400, even when the values are the same.
- `docs/openapi.yaml` describes the type filter in the same change.

## Edge cases

- The user has no items of the requested type: the response is 200 with an empty page, as the unfiltered list returns for an empty list.
- The user has items of the requested type, but none with the requested `status`: the response is 200 with an empty page.

## Out of scope

- Several types in one request, such as books and games together.
- Search by title and any other new filter.
- The open question in `PRD.md` about changing the type of an existing item.
- Rejecting unknown query parameters. The list still ignores them.
- Changes to `PRD.md`. It still lists "filter by type" as an open question. A separate `docs:` change will update it.

## Open questions

None.
