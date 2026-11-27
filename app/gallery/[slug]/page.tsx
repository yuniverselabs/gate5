import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { transaction, HttpError } from "@/server/db.mjs";
import { artwork } from "@/server/gallery.mjs";
import { absoluteUrl, publicPath } from "@/lib/seo";
import styles from "../page.module.scss";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
const get = cache(async (slug: string) => {
  if (!process.env.DATABASE_URL) notFound();
  try {
    return await transaction((sql) => artwork(sql, slug));
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) notFound();
    throw e;
  }
});
export async function generateMetadata({ params }: Props) {
  const { slug } = await params,
    item = await get(slug);
  return {
    title: item.title,
    description: item.description,
    alternates: { canonical: absoluteUrl("/gallery/" + slug + "/") },
    openGraph: {
      title: item.title,
      description: item.description,
      images: [absoluteUrl("/api/platform/media/" + slug + "/thumb/")].filter(
        Boolean,
      ) as string[],
    },
  };
}
export default async function Detail({ params }: Props) {
  const { slug } = await params,
    item = await get(slug);
  return (
    <main className={styles.page}>
      <article className={styles.wrap}>
        <Link href="/gallery/">← Gallery</Link>
        <header className={styles.heading}>
          <h1>{item.title}</h1>
          <p>{item.description}</p>
        </header>
        {/* eslint-disable-next-line @next/next/no-img-element -- authorize each media request */}
        <img
          className={styles.detailImage}
          alt={item.alt_text}
          src={publicPath("/api/platform/media/" + slug + "/full/")}
        />
        <h2>How it was made</h2>
        <p>{item.method_summary}</p>
      </article>
    </main>
  );
}
