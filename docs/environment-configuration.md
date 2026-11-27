# Environment configuration

Select Node 22 and the Next.js framework preset. Use the repository root and the default output directory.

| Variable | Scope | Purpose |
| --- | --- | --- |
| DATABASE_URL | Server | Pooled TLS PostgreSQL URL for this environment. The migration creates the gatefive schema. |
| CRON_SECRET | Server | Random bearer credential for Vercel's pruning request. Generate separately in each environment with a password manager or `openssl rand -hex 32`. |
| RELAY_EXTERNAL_ACCESS_ENABLED | Server | Set to false. An unset flag also closes external Relay operations. |
| NEXT_PUBLIC_CONTACT_EMAIL | Public | Monitored address for privacy, accessibility and publication requests. |
| NEXT_PUBLIC_SITE_URL | Public, production build | Final HTTPS canonical origin. Leave empty for Preview. |
| NEXT_PUBLIC_BASE_PATH | Public, optional build setting | Leave unset for a root-domain Vercel deployment. |
| VERCEL and VERCEL_ENV | Supplied by Vercel | Secure cookies and Preview indexing behavior. |

Keep Preview and Production credentials separate. Use a private local .env.local only for local or Preview initialization. Where available, use the provider's sensitive variable setting for server credentials. Environment changes require a new deployment. The ad switch in the application is disabled.
