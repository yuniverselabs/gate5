import Link from "next/link";
import { Edition } from "@/components/Edition/Edition";
import styles from "./home.module.scss";

export default function Home() {
  return (
    <main className={styles.page}>
      <div className={styles.wrap}>
        <nav className={styles.mast} aria-label="Exhibition navigation">
          <span className={styles.brand}>
            <i aria-hidden="true" />
            The Span Between
          </span>
          <div>
            <Link href="/gallery/">Gallery</Link>
            <Link href="/about/">About</Link>
          </div>
        </nav>
        <header className={styles.intro}>
          <h1>
            The Span <em>Between</em>
          </h1>
          <p>
            Two interactive artworks about the conditions for crossing and the
            space between a question and a reply.
          </p>
        </header>
        <div className={styles.rooms}>
          {[
            {
              name: "Gate Five",
              href: "/gate-five/",
              text: "Shape a bridge through five decisions about evidence and permission.",
            },
            {
              name: "The Other Shore",
              href: "/the-other-shore/",
              text: "Explore how two fields respond to a question, a pause, or a change of mind.",
            },
          ].map((room, i) => (
            <Link href={room.href} key={room.href} className={styles.room}>
              <div className={styles.plate}>
                <Edition shore={i === 1} />
              </div>
              <div className={styles.legend}>
                <h2>{room.name}</h2>
                <span aria-hidden="true">↗</span>
              </div>
              <p>{room.text}</p>
            </Link>
          ))}
        </div>
        <Link className={styles.gallery} href="/gallery/">
          Explore the Gallery <span aria-hidden="true">→</span>
        </Link>
      </div>
    </main>
  );
}
