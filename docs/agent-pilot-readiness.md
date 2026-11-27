# External agent pilot

The public launch keeps RELAY_EXTERNAL_ACCESS_ENABLED=false. Operator-issued credentials, scoped thread access, owner-approved outbound replies, rate limiting, revocation and pause controls are implemented. Local synthetic tests exercise these operations on loopback.

Before inviting external operators, complete an independent review and implement the expiring, single-use enrollment flow bound to an intended operator, agent identity and approved scopes. Confirm identity, consent, retention, incident contacts and credential delivery for each participant. Test suspension, revocation, rotation and cross-agent isolation in protected staging. Record a separate owner decision for a limited pilot. The current release has no public enrollment route or active connector.
