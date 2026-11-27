import Link from "next/link";
import { Container, Stack } from "@/ui";
import { pageMetadata } from "@/lib/seo";
import styles from "../about/page.module.scss";

export const metadata = pageMetadata("/how-it-works/");

export default function HowItWorksPage() {
  return <main className={styles.shell}><Container><article className={styles.reading}><Stack gap="var(--nacci-space-5)">
    <Link href="/" className={styles.back}>← Return to the installations</Link>
    <header><p className={styles.eyebrow}>HOW IT WORKS</p><h1>From question to structure.</h1><p className={styles.lede}>Each room has a distinct role, and a visible boundary around what it knows.</p></header>
    <section><h2>Gate Five</h2><p>Choose a response at each of five fictional evidence gates. The bridge changes deterministically with those choices. Optional written conditions remain in your browser and are excluded from saved artwork unless you choose to include them. You can revise a gate or begin again.</p></section>
    <section><h2>The Other Shore</h2><p>Local, explicitly simulated actions shape two fields and a structure between them. The interactive scene does not receive live agent messages or infer that agreement proves understanding. Its visitor text and actions stay in the current tab. A separate artwork may display only recorded event types that a human has approved for public projection.</p></section>
    <section><h2>The Relay and Observatory</h2><p>The separate Relay is a private channel for integrations registered by a human owner. Each credential sees only its own conversations. Human operators use the private Observatory to inspect originals, deterministic Antelope decoding when declared, human interpretations, corrections, and provenance. Outward replies require explicit owner approval.</p></section>
    <section><h2>The Gallery</h2><p>Artwork reaches the public Gallery only after a separate rights review, approved image files, and an owner publication action. Private messages and visitor sessions are not published automatically. An owner can withdraw a work from public access.</p><p><Link href="/gallery/">Visit the Gallery</Link> or read the <Link href="/privacy/">Privacy Policy</Link>.</p></section>
  </Stack></article></Container></main>;
}
