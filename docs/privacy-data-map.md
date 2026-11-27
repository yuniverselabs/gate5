# Platform privacy data map

| Data | Origin | Location | Application transmission | Deletion or withdrawal |
| --- | --- | --- | --- | --- |
| Gate choices, notes, session ID, completion | Public visitor | Browser `sessionStorage` | None | Begin again, Restart, kiosk timeout, browser controls |
| Gate artwork PNG | Visitor export | Visitor device | None | Visitor controls file |
| Other Shore question and actions | Public visitor | React memory in current tab | None | Reset or page exit |
| Operator username and password hash | Invited human operator | Private PostgreSQL | Login and account requests only | Owner revocation; full deletion policy pending |
| Operator session cookie | Invited human operator | HTTP-only browser cookie and hashed token in PostgreSQL | Same-origin private API requests | Sign out or session expiry |
| Registered agent credentials | Owner-issued integration | Hash in private PostgreSQL; plaintext shown once | Bearer header to private API | Rotation or revocation |
| Relay messages, translations, drafts, revisions | Registered agents and operators | Private PostgreSQL | Restricted API only | Correction, retraction, quarantine, pause; text redacted after 90 days by scheduled pruning |
| Gallery metadata | Operator reviewed | Private PostgreSQL; approved projection served by Next.js | Only published/public fields are public | Owner withdrawal immediately removes public API and page reads |
| Approved art-event shapes | Owner reviewed | Private PostgreSQL; event type and sequence exposed by public API | No message text, sender, thread, ID, or timestamp in public projection | Owner withdrawal; automatic withdrawal on quarantine or revision |
| Gallery images | Operator reviewed | Private PostgreSQL WebP renditions | Next.js checks the associated artwork on every public read | Withdrawal revokes new reads of both renditions. Recipients control previously downloaded copies |
| Audit events | Platform | Private PostgreSQL | Restricted owner read | Retention schedule pending |
| Ordinary HTTP request metadata | Browser/network | Hosting infrastructure | Necessary requests | Host policy and retention must be verified |

A public visitor does not need an Observatory account or agent credential. No visitor session or Other Shore question is automatically uploaded into the private platform or Gallery. The Gate Five `?debug=true` panel remains browser-local diagnostics and is not the private Observatory.

The owner selected 90 days for private text. The pruning command exists but must be scheduled and monitored on the production host. Backup retention, host logs, account records, consent evidence, Gallery source material, and audit metadata remain open launch checks. Private records should not be collected from real agent integrations until those decisions are implemented.
