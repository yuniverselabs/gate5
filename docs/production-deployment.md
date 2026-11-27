# Production deployment

Follow the [Vercel release guide](vercel-release.md). The production decision belongs to the owner after completing the [release checklist](launch-go-no-go.md). The release is built from the gate5 checkout. Keep the external Relay closed throughout deployment.

Choose the canonical host before setting NEXT_PUBLIC_SITE_URL. Add it under the project's Domains settings, use the exact DNS records Vercel shows, and verify the certificate. Set the alternate www or apex hostname to redirect to that canonical host. Keep the database connection, cron secret and operator credentials in their approved secret stores. For migrations against Production, inject the database URL into a private administrative terminal through the secret manager and unset it afterward.

After promotion, verify robots.txt, sitemap.xml, the social card, canonical metadata and a fresh anonymous journey on the canonical domain. To verify search ownership, select the domain in Google Search Console and Bing Webmaster Tools, add each service's verification record to DNS as instructed, then submit the canonical sitemap after approval.
