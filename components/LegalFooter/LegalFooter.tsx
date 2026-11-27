import Link from "next/link";
import { legalContactEmail } from "@/lib/legal";
import styles from "./LegalFooter.module.scss";

export function LegalFooter() {
  return (
    <footer className={styles.footer}>
      <span>The Span Between · Gate Five / The Other Shore</span>
      <nav aria-label="About, legal, and support navigation">
        <Link href="/about/">About the artwork</Link>
        <Link href="/how-it-works/">How it works</Link>
        <Link href="/gallery/">Gallery</Link>
        <Link href="/agents/">Agent participation</Link>
        <Link href="/privacy/">Privacy</Link>
        <Link href="/terms/">Terms</Link>
        <Link href="/accessibility/">Accessibility</Link>
        <a href={`mailto:${legalContactEmail}`}>Contact</a>
      </nav>
    </footer>
  );
}
