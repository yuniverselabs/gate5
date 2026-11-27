# Vercel release

Use the gate5 Git checkout as the project root. The build preset is **Next.js**, npm is the package manager, and Node 22 is the runtime. Use the default output directory. Vercel serves the application at the root of its assigned domain. The historical Phase 8A audit describes the pre-port implementation.

1. **Prepare a private repository.** In the gate5 folder, inspect `git status --short` and `git remote -v`. Check that origin is your intended private repository. Review the source and lockfile, then commit locally. Keep .env.local, database dumps, credentials, raw artwork and generated build folders out of Git.
2. **Create the Vercel project with protection first.** Sign in to your Vercel team. From the checkout, use the Vercel CLI (`npx vercel login`, then `npx vercel link`) to create or select the project. Select the intended team, choose the name gate5 and use the current directory. If the CLI offers to connect Git immediately, defer it until the preview is approved. Linking alone does not deploy it. In Settings → Deployment Protection enable protection for previews. Leave automatic Git production deployments disconnected until you are ready. [Deployment Protection](https://vercel.com/docs/deployment-protection)
3. **Create Preview storage.** Use Storage → Create Database → Neon Postgres (or your managed PostgreSQL provider). Use separate Preview and Production databases or branches with distinct credentials. Connect the Preview database to the project and ensure the **pooled** TLS connection string is named DATABASE_URL for Preview. The server uses the gatefive schema. Private image storage is in the same database. Do not expose that schema through a public database API. [Postgres integrations](https://vercel.com/docs/postgres)
4. **Set environment variables.** In Preview set DATABASE_URL, RELAY_EXTERNAL_ACCESS_ENABLED=false, CRON_SECRET (random secret), and NEXT_PUBLIC_CONTACT_EMAIL. Leave NEXT_PUBLIC_SITE_URL empty in Preview. Put the same Preview DATABASE_URL in your local ignored .env.local to initialize the schema. Keep all secrets server-only. On Production use separate credentials, set NEXT_PUBLIC_SITE_URL to the final HTTPS origin and keep the external access flag false. Ads are disabled in the application.
5. **Initialize Preview.** On this Mac, select Node 22 with `nvm install 22` and `nvm use 22`. In the gate5 directory run `npm ci`, `npm run db:migrate` and `npm run db:owner -- myusername`. The schema migration is transactional. The owner command creates an account and displays its password in the terminal. Review with `npm run dev` locally, then run `npx vercel deploy` for a Preview build. Open the preview signed out in another browser and verify Vercel requests authentication.
6. **Review the hosted preview.** Walk both installations on desktop and mobile. Test owner and restricted viewer accounts, approve a test image and withdraw it. Confirm a fresh direct request for both image URLs returns 404 after withdrawal. Check the Relay returns 503 while closed and anonymous operator reads return 401. Review keyboard navigation, screen-reader output, policy text, the monitored contact and image rights. For publication testing only, an owner may turn off maintenance and the publication pause. Keep Relay closed.
7. **Prepare production and rollback.** Verify a backup and restore into a separate database, including images. Set database and Vercel usage alerts. Verify the daily authenticated pruning job for 90-day message text. Vercel Cron uses CRON_SECRET as a bearer credential. Keep routine logs free of message bodies. Record the last known good commit and deployment. A deployment rollback changes application code; use a verified backup for database recovery.
8. **Release after approval.** Tag the reviewed commit, push the reviewed source to its intended Git repository, and apply the migration and owner setup against the verified production database. Use Settings → Domains to add the chosen domain, follow the exact DNS records Vercel gives you and verify HTTPS. Run `npx vercel deploy --prod --skip-domain` and check that build using production resources. When ready to switch traffic, run `npx vercel promote <deployment-url>`. Check the custom domain, sitemap, public art, private authorization and closed Relay. Record the deployment URL, commit and time. [Deploy](https://vercel.com/docs/cli/deploy) · [Promote](https://vercel.com/docs/cli/promote)

## Check your protected Preview

Open the deployment URL while signed out. It should show Vercel's access screen before serving the site. Sign in to Vercel in that browser, then visit the following paths:

| Path or action | Expected result |
| --- | --- |
| `/gate-five/` and `/the-other-shore/` | Both installations open and respond without an Observatory account. |
| `/api/platform/relay/threads/` | HTTP 503 and “External Relay is closed.” |
| `/api/platform/operator/me/` before Observatory sign-in | HTTP 401. |
| `/observatory/` | Owner can sign in. A restricted viewer can read permitted records and cannot publish or change controls. |
| Published artwork page, thumbnail and full image | All three load. Withdrawing the work makes fresh requests to each URL return 404. |
| A public Preview page | Response includes a noindex header. |

Use your browser's Network panel to see the HTTP status. Repeat these checks on the production deployment before promotion.

## Recovery rehearsal

Use your database provider's backup or restore feature to restore the Preview database into an isolated recovery database. Point a protected rehearsal deployment at the restored database. Verify an operator can sign in, a published test image has the expected bytes, a withdrawn test image stays private, and the Relay is closed. Record the backup identifier and recovery time. Test promotion back to a previously verified application deployment on a staging project. On an incident, close the Relay, pause publication and outbound replies, preserve audit records, and restrict traffic while recovering the affected system.
