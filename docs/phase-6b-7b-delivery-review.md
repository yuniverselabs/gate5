# Phase 6B and 7B delivery review

> Historical record of the PHP/SQLite implementation. For the current Next.js release, use the [Vercel guide](vercel-release.md).

The user chose the Vairify Observatory hosting pattern, PHP, and SQLite. This workspace now has a local implementation and a combined release package. It has **not** been installed on the production host.

## Phase 6B: private foundation

- `backend/migrations/001_core.sql` defines operator roles, durable emergency controls, registered agents, scoped credentials, private threads, messages, translations, drafts, revisions, art events, Gallery records, audit events, and durable rate limits.
- `backend/src/bootstrap.php` enforces private configuration, SQLite outside the document root, hashed passwords, strict same-origin CSRF checks, secure operator sessions, bearer credential scopes, and fail-closed controls. PHP authorizes each database read and write; SQLite has no row-level-security feature.
- The static `/observatory/` shell prerenders no private records. The PHP API authenticates every private request. Owners can manage members, agents, pause controls, response approval, publication, and withdrawal. Curators can prepare private records; viewers have read access.
- The sibling Vairify implementation was inspected. Its single-admin PHP session and private file pattern informed this design; its traffic data model was not reused.

## Phase 7B: curated Gallery

- The static Gallery route shows an honest empty state. In the full release, a PHP renderer replaces that one route and reads only `published` and `public` records from SQLite. It serves crawlable listing and detail HTML without JavaScript.
- Gallery records begin private. A curator or owner records rights basis, permission reference where needed, title, description, image paths, alt text, and method. An owner publishes only after both approved, size-limited image files exist in the public gallery-assets directory and publication is enabled.
- Listing queries use `LIMIT 24 OFFSET` and `published_at DESC,id DESC`; the page and installation filter are validated. Withdrawal removes the item from public API and HTML detail responses immediately, returning 404.
- The package contains no private config, database, credentials, or artwork files. Production artwork must be reviewed and uploaded separately.

## Local verification

- Frontend lint, type checking, 64 unit and interaction tests, and production build pass.
- PHP syntax checks and the loopback integration suite pass, including auth, roles, CSRF, session password change, agent isolation, replay and idempotency, pause, approval, Gallery publication/withdrawal, a 25-item pagination boundary, and 90-day text pruning.
- Static discovery and HostGator package verifiers pass; the combined platform package places PHP only in the intended public entry points and private source outside `public_html`.

## Remaining release decisions

Production HostGator paths, PHP modules, TLS behavior, private SQLite backups, host logs, and operator MFA must be checked on the actual account. The public Privacy/Terms text has been updated to describe the split between browser-local visitors and private Relay/Observatory, but operator identity, retention of other record classes, and jurisdiction-specific terms still need owner and legal review. The owner must explicitly approve deployment. See [platform operations](platform-operations.md) and [launch checklist](launch-approval-checklist.md).
