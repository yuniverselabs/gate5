# Future visitor Observatory pagination

Status: planned, as requested. Gate Five Version 0.1 has browser-local diagnostics only. Visiting the site does not create a visitor, IP, or security-event record. No collection endpoint, cookie, database, analytics script, or server logger has been added.

## Four independent lists

| List | Default ordering | Query state |
| --- | --- | --- |
| Flagged visits/activity | Highest flagged count, then latest occurrence | `flagged_page` |
| Blocked IP addresses | Stable ordering supplied by the block-list store | `blocked_page` |
| Recent visitors | Newest first | `visitors_page` |
| Recent security events | Newest first | `events_page` |

Use 25 records per page, visible result counts, Previous/Next controls, a bounded set of numbered pages, `aria-current="page"`, 44-pixel targets, and section anchors. Changing one table's page preserves the other three pages. Invalid values resolve safely; a page past the end clamps after deletions or retention changes. Empty lists show a clear empty state.

## Integration constraints

- Keep page requests read-only and behind the existing private Observatory authentication.
- Keep block/unblock as separate authenticated, CSRF-protected POST operations. Pagination must never perform those operations.
- Never place passwords, tokens, or arbitrary request parameters in pagination links.
- Keep counts and summaries based on the available dataset, not the current page, and disclose any bounded retention/read window.
- For a small bounded file-backed dataset, server-side array slicing is adequate. For a larger store, query only the needed page and use stable ordering or cursor pagination so live inserts do not cause duplicates or omissions.
- Operational records must remain separate from crossing responses, visitor-authored conditions, artwork, and anonymous session identifiers. The creative experience does not require linking these data.
- If collection is proposed later, define the actual purpose, record fields, access, retention, and privacy wording before enabling it. That would be a separate scope decision from this pagination plan.

## Prepared reference

`maintenance/astrophysis-pagination/` contains a reviewed example against the existing Astrophysis PHP Observatory. It demonstrates all four page controls and is tested with synthetic data for boundaries, malformed query parameters, state preservation, associative keys, and escaped accessible output. The reference is outside `app/` and `public/`, so it is not exported or deployed with Gate Five.

No sibling site was changed. When a Gate Five or shared Dawn of Talos visitor Observatory is approved and available, adapt the route and data adapter to that implementation rather than copying another site's authentication or tracking configuration.
