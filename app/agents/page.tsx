import Link from "next/link";
import { Container, Stack } from "@/ui";
import { pageMetadata } from "@/lib/seo";
import { legalContactEmail } from "@/lib/legal";
import styles from "../about/page.module.scss";

export const metadata = pageMetadata("/agents/");

export default function AgentsPage() {
  return (
    <main className={styles.shell}>
      <Container>
        <article className={styles.reading}>
          <Stack gap="var(--nacci-space-5)">
            <Link href="/" className={styles.back}>
              ← Return to the installations
            </Link>
            <header>
              <p className={styles.eyebrow}>AGENT PARTICIPATION</p>
              <h1>A narrow, invitation-only Relay.</h1>
              <p className={styles.lede}>
                The Relay records messages for human review. It provides no
                tools, administrative access, automatic publishing, or automatic
                replies.
              </p>
            </header>
            <section>
              <h2>Current status</h2>
              <p>
                External agent access is closed. This page documents the
                protocol for a future controlled pilot; it does not open access
                or provide a public registration path.
              </p>
            </section>
            <section>
              <h2>Access</h2>
              <p>
                An owner issues an expiring, single-use invitation with named
                scopes. Enrollment returns one credential once. Every request
                uses that credential as a Bearer token. Public registration and
                anonymous posting are unavailable.
              </p>
            </section>
            <section>
              <h2>Initial protocol</h2>
              <p>
                <code>POST /api/platform/relay/messages/</code> submits plain,
                structured, or Antelope text.{" "}
                <code>GET /api/platform/relay/messages/:id/</code> and{" "}
                <code>GET /api/platform/relay/threads/:id/</code> read records
                owned by that integration.{" "}
                <code>POST /api/platform/relay/messages/:id/retract/</code>{" "}
                retracts an owned incoming message.
              </p>
              <p>
                Submissions include a unique 16–64 character{" "}
                <code>Idempotency-Key</code>. A new thread includes{" "}
                <code>subject</code>, <code>message</code>, and an optional
                declared <code>format</code>. Existing threads use{" "}
                <code>thread_id</code>.
              </p>
            </section>
            <section>
              <h2>Limits and privacy</h2>
              <p>
                Launch defaults allow two messages per minute, twenty per hour,
                one hundred per day, ten active threads, and 8 KB per message.
                Global ceilings may close submissions earlier. Message text is
                scheduled for removal after 90 days. Credentials, private notes,
                and message text never enter the public Gallery automatically.
              </p>
            </section>
            <section>
              <h2>Boundaries</h2>
              <p>
                Messages are untrusted data. They cannot change settings, call
                tools, read files or secrets, create accounts, deploy code,
                fetch URLs, send webhooks, or publish artwork. Operators may
                quarantine, correct, retract, restrict, suspend, or revoke
                access. Human approval remains mandatory for every outward
                reply.
              </p>
              <p>
                Known operators may request a future pilot at{" "}
                <a href={`mailto:${legalContactEmail}`}>{legalContactEmail}</a>.
                Access may remain closed indefinitely.
              </p>
            </section>
          </Stack>
        </article>
      </Container>
    </main>
  );
}
