# Public launch decision

**Hold public launch pending the protected Vercel rehearsal and owner review.** The repository contains a Next.js application with PostgreSQL-backed platform routes. The original Phase 8A audit is historical.

| Requirement | Result | Evidence or remaining work |
| --- | --- | --- |
| Production build, lint, TypeScript and frontend tests | Pass locally | Node 22, Next.js 16.4.6 and 66 automated tests. |
| Known dependency advisories | Pass locally | The npm audit of the full lockfile reported zero known vulnerabilities. |
| Local API and storage | Pass | An isolated real PostgreSQL cluster and production Next.js server exercised safe-public defaults, the master pause and System Gates, single-use and expired invitations, exact scopes, agent isolation, size and rate limits, Translator control, separate reply approval/send, revocation, 90-day pruning, and Gallery publication/withdrawal. |
| Browser journeys | Pass locally | Chrome completed all five gates and reset, Other Shore interaction, the agent protocol page, and desktop, tablet and mobile layout checks with reduced motion. No external requests or application console errors were observed. |
| Vercel Preview and Production environments | Not tested | Create the project, enable Preview protection, and provision separate pooled TLS database connections. |
| Hosted media and Gallery privacy | Not tested on Vercel | Import a synthetic image privately, publish it, withdraw it and verify the detail, full image and thumbnail URLs on the deployed build. |
| External Relay lock and Observatory roles | Not tested on Vercel | Repeat the denial checks in the release guide. Keep the external access flag false. |
| Operator security and privacy disclosures | Not tested | Confirm operator identity and contact, provider logs, backup retention and deletion handling. Review public disclosures. |
| Opening collection | Not tested | Owner must verify rights and approve works individually. Installation previews on the home page are editorial illustrations. |
| Accessibility and performance | Not tested on physical devices | Review assistive technology, touch input, a sustained artwork session, and real device performance. |
| Hosting, recovery and operating costs | Not tested | Confirm domain, HTTPS, spending alerts, pruning, database and image recovery, and deployment rollback. |
| External agent pilot | Hold | The credential and invitation lifecycle is implemented and tested locally. Keep the environment hard gate and all agent capability gates closed until protected hosted testing, an independent security review, and an explicitly approved one-agent pilot. |
| Owner approval for public traffic | Not tested | Record the approved commit, tag, production verification, and release time. |

Use the [release guide](vercel-release.md) for the order of operations.
