import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./LegalPage.module.scss";

export function LegalPage({ eyebrow, title, lede, date, children }: { eyebrow: string; title: string; lede: string; date: string; children: ReactNode }) {
  return <main className={styles.shell}>
    <div className="nacci-container">
      <Link className={styles.back} href="/">← Return to the installation</Link>
      <p className={styles.eyebrow}>{eyebrow}</p>
      <h1>{title}</h1>
      <p className={styles.lede}>{lede}</p>
      <p className={styles.date}>Effective and last updated: {date}</p>
      <div className={styles.sections}>{children}</div>
    </div>
  </main>;
}

export function LegalSection({ number, title, children }: { number: string; title: string; children: ReactNode }) {
  return <section><span>{number}</span><div><h2>{title}</h2>{children}</div></section>;
}
