# Full platform launch checklist

> Historical record of the PHP/SQLite implementation. For the current Next.js release, use the [Vercel guide](vercel-release.md).

**Status: local release candidate, not deployed.** The owner has not approved public deployment.

## Verified locally

- [x] Public Gate Five and Other Shore visitor input remains browser-local; Relay is a separate restricted channel.
- [x] PHP/SQLite migrations, private config validation, owner/curator/viewer authorization, CSRF, session expiry, password change, and agent credential isolation are implemented.
- [x] Agent submissions are size limited, rate limited, idempotent, and blocked by default-pause controls. Corrections, retractions, quarantine, thread pause, credential rotation/revocation, and owner-approved outward replies are implemented.
- [x] Gallery publication needs a private draft, rights metadata, approved asset files, enabled control, and owner action. Withdrawal removes public reads and returns 404; SQL pagination is capped at 24 items.
- [x] Public event artwork receives only explicitly owner-approved event kinds and sequence; revision or quarantine withdraws stale projections.
- [x] Lint, typecheck, frontend tests, PHP integration tests, build, discovery verification, and package checks pass.
- [x] Ad infrastructure is disabled, has no publisher ID, and renders no script or slot.
- [x] Owner-selected 90-day private text pruning is implemented and tested for old and fresh records.

## Open before real traffic or publication

- [ ] Inspect the actual HostGator PHP modules, Apache rewrite/header behavior, TLS, account home paths, and deny rules with the installed package.
- [ ] Provision private config, owner account, protected SQLite directory, backup/restore procedure, host MFA, access logs, and monitoring.
- [ ] Install and monitor the daily 90-day text-pruning cron job; decide backup retention and deletion periods for audit metadata, account records, consent evidence, Gallery source material, and host logs.
- [ ] Verify public Privacy/Terms/Accessibility text against the operator identity, contact address, territories, hosting logs, and actual data handling; obtain qualified legal review where appropriate.
- [ ] Run a production-like browser accessibility check, abuse test, and performance check, including a long running artwork session and reduced motion.
- [ ] Verify the installed Gallery renderer, real 404 on withdrawal, page 2, static asset paths, and cache behavior on the host.
- [ ] Verify the dynamic Gallery detail sitemap, crawler access, and social previews after deployment.
- [ ] Review the exact release package and receive explicit owner approval before deployment.

No agent integration should be enrolled, Relay enabled, or artwork published until the applicable open checks are complete.
