# Prepared Observatory pagination change

Status: a prepared, locally tested reference for future work; not applied to either site. The user clarified that Gate Five's pagination should be planned for when a visitor Observatory exists. The example integrates with `Astrophysis/public/observatory-ops-4e91c7/index.php`, where those four lists exist today. Do not install this Astrophysis-specific dashboard in Gate Five. The future integration requirements are in `docs/observatory-pagination-plan.md`.

- `index.php`: the reviewed dashboard with pagination integrated in its four tables.
- `_pagination.php`: shared pagination and accessible navigation rendering.
- `pagination-test.php`: synthetic-data checks; do not deploy this test file.
- `pagination.patch`: a dry-run-validated reference patch for the inspected Astrophysis dashboard, not an instruction to apply it.

Each table displays 25 rows, has independent query state, keeps the other tables' pages in navigation links, and includes Previous/Next, bounded page numbers, current-page semantics, result counts, and a section anchor. Empty, malformed, and out-of-range requests are handled. Associative IP keys are preserved. Existing login, CSRF checks, block/unblock operations, retention, and aggregate counts are unchanged.

Existing bounded reads remain: up to 2,500 visits and 1,000 events. Pagination makes all records in those current windows reachable; it does not create a full historical archive or change retention. No visitor data was accessed for testing.

Validation:

```sh
php -l maintenance/astrophysis-pagination/index.php
php -l maintenance/astrophysis-pagination/_pagination.php
php maintenance/astrophysis-pagination/pagination-test.php
```

Before applying, compare the target `index.php` with the reviewed baseline; preserve any intervening edits. This directory is not part of Gate Five's static export.
