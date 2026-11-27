import Link from "next/link";
import { Container, Stack } from "@/ui";
import { CONCEPT_SECTIONS } from "@/lib/siteContent";
import { EVIDENCE_GATES } from "@/lib/evidenceGates";
import { pageMetadata } from "@/lib/seo";
import styles from "./page.module.scss";

export const metadata = pageMetadata("/about/");

export default function AboutPage() {
  return <main className={styles.shell}>
    <Container>
      <article className={styles.reading}>
        <Stack gap="var(--nacci-space-5)">
          <Link href="/" className={styles.back}>← Enter the installation</Link>
          <header>
            <p className={styles.eyebrow}>ABOUT THE ARTWORK</p>
            <h1>The Span Between: Gate Five</h1>
            <p className={styles.lede}>A crossing is not justified by possibility alone.</p>
          </header>
          {CONCEPT_SECTIONS.map(({ title, paragraphs }) => <section key={title}>
            <h2>{title}</h2>
            {paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </section>)}
          <section aria-labelledby="five-gates">
            <h2 id="five-gates">The five evidence gates</h2>
            <ol className={styles.gates}>
              {EVIDENCE_GATES.map((gate) => <li key={gate.id}>
                <h3>{gate.title}</h3>
                <p>{gate.evidence}</p>
                <p className={styles.condition}>What must remain true: {gate.condition}</p>
              </li>)}
            </ol>
          </section>
          <section>
            <h2>Experience the work</h2>
            <p>Gate Five is free to explore in a browser, with no account. Your responses shape a bridge, a final interpretation, and a Decision Brief you can copy. You can save a 3840 × 2160 artwork; your written conditions are included only if you choose “Include my words.”</p>
            <p>Keyboard controls, reduced motion, and written descriptions accompany the visual experience. The surrounding composition uses Nacci’s proportional layout framework. The work can also run as a gallery installation with automatic session clearing in kiosk mode.</p>
            <p>Your responses stay in this browser. Read about <Link href="/privacy/">privacy</Link> and <Link href="/accessibility/">accessibility</Link>, or <Link href="/">begin your crossing</Link>.</p>
          </section>
        </Stack>
      </article>
    </Container>
  </main>;
}
