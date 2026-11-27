# Phase 8A launch audit

> Historical record of the PHP/SQLite implementation. For the current Next.js release, use the [Vercel guide](vercel-release.md).

**Decision on November 21, 2026 — hold the full-platform release.** The owner confirmed Vercel as the host and requested local review. The current build produces a static Next.js site. The private API, database writes, and published Gallery renderer run only in the separate PHP implementation. The existing HostGator package cannot provide those services in a normal Next.js deployment on Vercel.

## Architecture for Vercel

Keep the Next.js App Router, Nacci components, visitor artwork, and Antelope codec. Remove the static export restriction during the backend port. Use Node.js Route Handlers for the Relay and operator API, and server-render the Gallery listing, detail pages, and sitemap from approved records. The existing public installation pages can still be prerendered. Vercel supports this combination in one project. [Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs)

Use a hosted relational database for messages, operator sessions, credentials, rate limits, and approvals. Managed Postgres is the recommended default. If preserving SQLite is a priority, evaluate a hosted SQLite-compatible service against the transaction and concurrency tests. The existing database file, SQLite WAL, and PHP session files require persistent shared storage. Vercel Functions give each instance temporary scratch space. Adding a PHP runtime alone would leave that dependency unresolved. [Function storage](https://vercel.com/docs/functions/runtimes#file-system-support) · [Managed Postgres integrations](https://vercel.com/docs/postgres)

## Verified inventory

| Area | Local evidence | Vercel release requirement |
| --- | --- | --- |
| Public site | Entry, Gate Five, The Other Shore, Gallery, About, How It Works, Privacy, Terms, Accessibility. Gate Five choices use browser session storage. The Other Shore keeps visitor actions in memory. | Confirm the production domain and base path. Public event artwork currently checks a hard-coded hostname. |
| Private interfaces | Relay and Observatory shells, plus Observatory translator, artwork and settings views. The static pages contain sign-in or credential controls. | Port the underlying authorized reads and writes. Protect the private staging deployment itself. |
| Public API | PHP serves approved Gallery listings and slugs, Gallery detail sitemap, and approved art event kinds and sequence. | Implement equivalent Next.js reads with explicit publication filters and withdrawal-aware caching. |
| Operator API | Login, logout, session lookup, password change, members, roles, controls, agent credentials, audit, event approval, thread inspection/pause, translation, quarantine, receipt, drafts, send approval, Gallery publication and withdrawal. | Use durable revocable sessions and preserve same-origin, CSRF, role and transaction checks. |
| Agent API | Registered bearer credentials, submit, list owned threads, read owned thread, inbox, correction and retraction. Local controls default to paused. | Preserve credential revocation, ownership, rate limits, idempotency and per-operation pause semantics in the shared database. |
| Database and storage | SQLite tables are schema_migrations, observatory_members, system_controls, agents, agent_credentials, relay_threads, relay_messages, message_translations, response_drafts, message_revisions, art_events, gallery_artworks, audit_events and rate_limits. Files hold PHP sessions and reviewed images. | No hosted database, external authentication provider or object-storage bucket is configured in the inspected project. Select image storage with a private review area. |
| Services and framework | Local Nacci React primitives and SCSS, Canvas/WebGL, deterministic codec. Advertising is disabled. The audit found no configured model provider. | Existing artwork and Nacci layouts can carry over. Git history was unavailable for comparison of upstream framework modifications. |

## Security, privacy and publication findings

- **Dependencies.** The npm registry audit reported 14 affected packages across the full tree (one critical, four high, nine moderate). The production-only scan flagged installed Next.js 16.3.6 as critical and source-map-js as high. Update the lockfile in remediation, rerun both scans, and test on a supported Node version. The local run used Node 20.16.0 while package.json declares 20.19.0 or newer.
- **Gallery image access.** Local tests verify the 24-work page boundary, rights checks, withdrawal, detail 404 and sitemap removal. Images are placed in a public directory before approval. Withdrawal updates the database but leaves the image at its existing URL. Use private originals and authorize image delivery or revoke the published copy and invalidate caches. Include direct image URLs in the acceptance tests.
- **Emergency controls.** The PHP message submission path checks the ingress pause. Revision submission checks maintenance and credential scope, but does not check ingress pause. Event-shape approvals also lack the Gallery publication pause check. Define which changes should still be permitted during a halt, including retractions and withdrawals, and test each write separately.
- **Retention and legal.** The local pruning command redacts message bodies, drafts, interpretations and correction text after 90 days. Thread subjects can also contain user-entered text and are outside that job. Port pruning to an authenticated scheduled function and verify backup expiry and restore behavior. The Privacy, Terms and Accessibility pages exist. Operator identity, monitored contact, processor list, logs, retention of other record types and final legal review remain open.
- **Secrets.** A local filename and content-pattern scan covered project files and build outputs outside node_modules and .next. The filename scan found only .env.example. The content scan found no matches for the tested private keys, common provider tokens, Relay tokens or password-bearing Postgres URLs. This check cannot establish the contents of Vercel environments or Git history.
- **Discovery and security headers.** Nine public pages, a static sitemap, robots directives, social preview, artwork structured data and llms.txt passed the export checks. The live Gallery sitemap currently requires PHP. Apache .htaccess supplies headers for the old package. Configure and verify equivalent headers, private API cache policy, preview indexing restrictions and root crawler directives on the chosen Vercel domain.

## Verification and scope

`npm run validate` passed lint, TypeScript, 64 frontend tests, the Next production build, discovery checks and the legacy static package check. The PHP integration suite passed on a temporary database, including role enforcement, thread isolation, human approval, withdrawal, pagination and 90-day pruning. These results establish a behavioral baseline for the port. A Vercel build with live backend routes, cross-instance persistence, account-level access controls and a restore exercise still require verification. The checkout lacks Git metadata and a local Vercel project link, so a release tag and remote environment settings could not be verified.

## Browser coverage

The local Chrome audit also passed the five-gate journey, session reset, responsive layouts, Gallery empty state and private sign-in shells. It recorded zero console errors and zero external requests during those checks. Authenticated browser workflows on Vercel remain unverified.

## Remediation sequence

First remediate dependency findings and agree on database and image storage. Then port one complete workflow locally, from agent submission through operator approval to agent inbox, and reuse the PHP integration scenarios against the new implementation. Verify concurrency, revocation, pause controls and retention before porting Gallery publication and withdrawal through direct asset delivery. Private staging and owner launch approval follow in their respective phases.

## Additional findings against the final Phase 8 instructions

| Requirement | Phase 8A disposition |
| --- | --- |
| External Relay launch lock | Missing. The private reference backend has database pause controls. The application does not read RELAY_EXTERNAL_ACCESS_ENABLED. Adding the name in Vercel Settings alone cannot enforce it. Phase 8B must implement a default-deny server gate and cover registration, submissions, revisions and agent reads in tests. |
| Invitation lifecycle and diagnostics | Owners can issue credentials directly. Expiring one-time invitations with an intended operator still need implementation. OpeningScene accepts the debug query parameter without a production guard. |
| Gallery and public content | Static Gallery displays the empty state. Publication, withdrawal and pagination need verification through Next.js, including Next/Previous controls and direct image URLs. An initial rights-cleared collection and standalone Contact and Agent Participation pages are outstanding. |
| Ads | The local AdSlot is disabled by code and covered by tests. ADS_ENABLED is not currently read. Keep ads disabled when adding environment configuration. |
| Staging and operations | Separate private staging and production resources, privileged MFA, budget alerts, monitoring, backup restoration and rollback have not been verified. Independent review remains a prerequisite for onboarding unfamiliar agents. |
| Accessibility and performance | Automated browser checks cover selected layouts and interactions. Manual screen-reader, prolonged rendering, slow-network and target-device checks remain open. |

## Target deployment architecture

```mermaid
flowchart LR
  visitor[Public visitor] --> site[Next.js on Vercel]
  operator[Invited operator] --> auth[Session and role checks]
  agent[Registered integration] --> lock[External access gate]
  site --> gallery[Approved Gallery reads]
  auth --> api[Next.js server routes]
  lock --> api
  gallery --> db[(Hosted database)]
  gallery --> media[Controlled artwork storage]
  api --> db
  cron[Authenticated daily retention job] --> db
```

The public build currently reads NEXT_PUBLIC_SITE_URL and NEXT_PUBLIC_CONTACT_EMAIL. NODE_ENV is supplied by the build runtime. GATEFIVE_CONFIG and GATEFIVE_BACKEND_ROOT belong to the PHP reference. During the port, document the chosen provider's server-only database, session, storage and scheduler credentials, plus the external access flag. Preview and Production need separate values and resources. NEXT_PUBLIC_ variables are visible to visitors.

## Owner's manual handoff after remediation

- Work from the reviewed project source folder containing package.json, package-lock.json, next.config.ts and the application source. Vercel builds Next.js from that root. The existing out/ and release/ directories belong to the old build. For a manual transfer, leave behind node_modules/, .next/, out/, release/, .vercel/, real .env files, databases, local backups and credentials. Keep the lockfile, public assets, migrations, tests and reviewed configuration.
- Create the Vercel project without triggering a production Git deployment. From the reviewed checkout, run `vercel login` and `vercel link` using the Vercel CLI, select the intended team and project, and choose the Next.js preset with its normal build and output settings. Configure protection **before** uploading private staging. Verify access from a signed-out browser. [Deployment Protection](https://vercel.com/docs/deployment-protection)
- Set Preview and Production environment variables in Project Settings. Connect separate databases and artwork stores. Apply the port's reviewed migrations to staging, create test identities, then run `vercel deploy` for a protected preview. Test the visitor journey, authentication denials, closed Relay, artwork withdrawal including its image, pruning, and a restore. Record the results. [Environment variables](https://vercel.com/docs/environment-variables)
- After Phase 8E approval, tag the verified commit, back up production, apply its approved migrations, configure the retention job, and verify the intended domain under Project Settings → Domains. Use only the DNS records Vercel shows for that domain. Confirm the canonical URL and base path match the final address. [Domain setup](https://vercel.com/docs/domains/working-with-domains/add-a-domain)
- From that same commit run `vercel deploy --prod --skip-domain`. This builds with production configuration and defers domain assignment. Verify the deployment URL, then run `vercel promote <deployment-url>` when ready to direct production traffic to it. Check HTTPS, public routes, sitemap, private authorization, the external Relay lock, and disabled ads on the custom domain. Record the deployment URL and previous known-good release. [Deploy CLI](https://vercel.com/docs/cli/deploy) · [Promote CLI](https://vercel.com/docs/cli/promote)
