# Recovery and rollback

1. Record the affected deployment and commit. Pause ingestion, outbound replies and publication. Set the external Relay flag false and redeploy if the environment setting changed.
2. Restrict the affected deployment. Use Vercel's deployment history to restore the last verified application version. Confirm that its schema expectations are compatible with the current database.
3. If data or images were damaged, restore the provider backup to a separate database. Review post-backup approvals and withdrawals before pointing traffic to a recovered copy. Keep the recovered environment private during reconciliation.
4. Verify an owner session, denial of viewer writes, the published and withdrawn artwork URLs, and the closed Relay. Confirm the pruning schedule and audit history.
5. Record recovery time, database identifier and deployment URL. Reopen public traffic after owner review.

Rehearse these steps with Preview data and preserve the last known-good deployment before the production release.
