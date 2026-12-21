# Sort the list by rating

ROADMAP task: Sort the list by rating.

## Goal

A user can see their list ordered by rating, highest first or lowest first, to find their best or worst items. The list keeps its default order when the user does not ask for a rating sort.

## Done when

- Without the `sort` query parameter, the list is sorted as before: newest first.
- `sort=rating_desc` returns the list with the highest rating first.
- `sort=rating_asc` returns the list with the lowest rating first.
- In both directions, items without a rating come after all rated items.
- A rating sort shows the same items as the unsorted list: items without a rating stay in the list, and `totalItems` and `totalPages` do not change.
- Items with the same rating are ordered newest first. The same applies to the group of items without a rating, in both directions.
- A rating sort works together with the existing `status` filter: the list holds only items with that status, ordered by rating.
- Pagination works as before: `page` and `perPage` select a page of the sorted list, so each item appears on exactly one page.
- An unknown or empty `sort` value returns 400 with the same error body as an unknown `status` value.
- `sort` sent more than once in one request returns 400, even when the values are the same.
- `docs/openapi.yaml` describes the rating sort in the same change.

## Edge cases

- `status=planned` or `status=in_progress` with `sort=rating_desc` or `sort=rating_asc`: no item has a rating, so the list is ordered newest first. This is not an error.
- A completed item without a rating (allowed today, see `PRD.md`) sorts with the items without a rating, at the end.
- All items on a page have no rating: the page is ordered newest first.
- An empty list with a rating sort returns an empty page, as the unsorted list does.

## Out of scope

- Sorting by any other field: title, completion date, update date.
- Sorting by several fields that the client chooses.
- A change to the default order.
- Filtering by type. It is a separate ROADMAP task.
- The rule that every completed item must have a rating.
- The open question in `PRD.md` about removing the rating of a completed item.
- Changes to `PRD.md`. It still states the list is sorted newest first and lists "other sort orders" as an open question.

## Open questions

None.
