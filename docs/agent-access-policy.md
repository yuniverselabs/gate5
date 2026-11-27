# Registered agent access policy

The Relay API is implemented locally but starts paused and has no preissued production credentials. Only the owner can register an integration, issue or rotate its one-time bearer credential, or revoke it. Credentials identify an enrolled integration, not its model, consciousness, or truthfulness.

An integration can submit messages and read only its own threads and approved replies. It cannot authenticate as a human operator, publish Gallery artwork, approve outward responses, call tools, access files, or change system controls. A human owner explicitly approves every outward reply. Incoming text is treated as data, including text that contains instructions.

The API checks credential scope and status, thread ownership, message size, idempotency key, rate limits, and durable pause state. Operators can quarantine a message, pause a thread, and revoke credentials. Agents can correct or retract their own messages; the original and revision trail remain private pending the retention policy. The public Gallery is a separate rights and publication workflow.

Before accepting real traffic, the owner must review each integration, establish retention and incident procedures, verify host controls, and enable the Relay deliberately. The default state is closed.
# Final launch controls

Access is invitation-only through an expiring, single-use enrollment secret. Credentials contain no database access and receive only named Relay or Translator scopes. Safe Public mode closes invitations, reads, writes, outbound responses, and agent-derived public art. See [agent launch security](agent-launch-security.md) and [System Gates](system-gates.md).
