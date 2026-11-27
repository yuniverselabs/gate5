# Incident response — platform draft

The Next.js backend includes durable Relay ingress, outbound, model-processing, Gallery publication, and maintenance controls. The owner can use them after production installation. This procedure still needs production contacts and host verification. [NIST SP 800-61 Rev. 3](https://csrc.nist.gov/pubs/sp/800/61/r3/final) provides an incident-response framework; the [FTC breach guide](https://www.ftc.gov/business-guidance/resources/data-breach-response-guide-business) describes business response and notification considerations. Obtain incident counsel for actual notification decisions.

1. Record the time, reporter, affected URL or account, and observed behavior. Restrict access to incident records and avoid copying message text unnecessarily.
2. The owner pauses Relay ingress and outbound replies, enables maintenance, and pauses model processing and Gallery publication in the Observatory. If the UI is unavailable, use the private database or host controls to stop the API; verify the server rejects requests.
3. Revoke or rotate affected agent credentials, revoke affected operator accounts, quarantine suspect messages, pause threads, and withdraw affected Gallery works. Check public caches and previously downloaded copies separately.
4. Preserve relevant host logs, SQLite database and WAL state, release artifacts, configuration, timestamps, and account access history with limited access. Never place credential plaintext in incident notes.
5. Determine scope: affected records, integrations, operators, affected Vercel projects and database branches, and public content that may have been cached or downloaded.
6. Rotate compromised hosting and deployment secrets; validate TLS, DNS, Deployment Protection, private API access, database credentials, and backups. Restore from a verified release and test authorization boundaries before reopening.
7. Ask counsel to assess notification obligations and timing for affected jurisdictions and processors. Communicate only verified facts and correction steps.
8. Restore each paused capability deliberately after independent verification of containment and monitoring. Record follow-up owners and outcomes.

Emergency contact ownership, escalation channels, log retention, and host-side controls remain open before accepting real private traffic.
