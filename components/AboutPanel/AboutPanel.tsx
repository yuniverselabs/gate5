import { Card, Stack } from "@/ui";
import Link from "next/link";
import styles from "./AboutPanel.module.scss";

export function AboutPanel() {
  return (
    <Card className={styles.panel}>
      <Stack gap="var(--nacci-space-3)">
        <p>
          The Span Between is an interactive artwork about what must be known—and what must remain possible—before an uncertain crossing begins.
        </p>
        <p>
          Five gates ask you to consider evidence, independent review, harm, public agency, and the ability to return.
        </p>
        <p>
          Your choices shape the structure between these shores. There is no correct path: caution is not failure, and movement is not a score.
        </p>
        <p>
          Your crossing stays on this device. Gate Five does not send your responses or written conditions to a server. In kiosk mode, sessions are automatically cleared between visitors.
        </p>
        <p><Link href="/about/">Read about the artwork and its five gates</Link></p>
      </Stack>
    </Card>
  );
}
