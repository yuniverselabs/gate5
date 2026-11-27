import Link from "next/link";
import { notFound } from "next/navigation";
import { Edition } from "@/components/Edition/Edition";
import { pageMetadata, publicPath } from "@/lib/seo";
import { transaction } from "@/server/db.mjs";
import { collection } from "@/server/gallery.mjs";
import styles from "./page.module.scss";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata("/gallery/");
export default async function Gallery({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; installation?: string }>;
}) {
  const { page = "1", installation = "all" } = await searchParams;
  if (
    typeof page !== "string" ||
    !/^[1-9][0-9]{0,5}$/.test(page) ||
    !["all", "gate-five", "other-shore"].includes(installation)
  )
    notFound();
  const result = process.env.DATABASE_URL
    ? await transaction((sql) => collection(sql, page, installation)).catch(
        () => null,
      )
    : null;
  if (result && Number(page) > result.pages) notFound();
  const url = (p: number) => `/gallery/?page=${p}&installation=${installation}`;
  return (
    <main className={styles.page}>
      <div className={styles.wrap}>
        <nav className={styles.breadcrumb}>
          <Link href="/">The Span Between</Link> / Gallery
        </nav>
        <header className={styles.heading}>
          <h1>The Gallery</h1>
          <p>Structures left behind by questions, decisions, and encounters.</p>
        </header>
        {result?.items.length ? (
          <>
            <p>
              {result.total} {result.total === 1 ? "work" : "works"}
            </p>
            <div className={styles.grid}>
              {result.items.map((item) => (
                <Link key={item.slug} href={`/gallery/${item.slug}/`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- private images must bypass the shared optimizer */}
                  <img
                    src={publicPath(`/api/platform/media/${item.slug}/thumb/`)}
                    alt={item.alt_text}
                    loading="lazy"
                  />
                  <h2>{item.title}</h2>
                </Link>
              ))}
            </div>
            <nav className={styles.pagination} aria-label="Gallery pages">
              {result.page > 1 && (
                <Link href={url(result.page - 1)}>← Previous</Link>
              )}{" "}
              Page {result.page} of {result.pages}{" "}
              {result.page < result.pages && (
                <Link href={url(result.page + 1)}>Next →</Link>
              )}
            </nav>
          </>
        ) : (
          <section className={styles.study}>
            <Edition shore />
            <div>
              <h2>
                {result
                  ? "The collection has not begun."
                  : "The collection is offline."}
              </h2>
              <p>
                {result
                  ? "Only works selected for publication appear here."
                  : "The installations are open while the collection is unavailable."}
              </p>
              <Link href="/">Explore the installations →</Link>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
