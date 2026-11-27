# Monitoring and costs

On Vercel, monitor availability and response codes for the home page, both installations, Gallery and private APIs. The closed Relay's expected 503 should be distinguished from a Gallery or database outage. Review function failures, duration and bandwidth. On the database provider, check connection use, storage growth, compute and backup retention. Set provider usage alerts to the owner's approved budget and test delivery to a monitored account.

Track the daily pruning job, authentication failures, rate-limit responses and operator audit actions. Avoid recording Authorization or Cookie headers, database URLs, passwords, visitor notes, message bodies or translation text. Hosting logs and backup retention need explicit owner decisions before real private traffic.

If costs rise unexpectedly, keep the external flag false, pause Relay, outbound and publication controls, restrict affected deployments and inspect provider usage. No model calls or ad integrations run at launch.
