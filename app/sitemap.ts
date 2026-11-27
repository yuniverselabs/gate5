import type { MetadataRoute } from "next";
import { absoluteUrl, siteUrl } from "@/lib/seo";
import { PUBLIC_PAGES } from "@/lib/siteContent";
import { transaction } from "@/server/db.mjs";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!siteUrl) return [];
  const pages = PUBLIC_PAGES.map(({ path }) => ({ url: absoluteUrl(path)! }));
  if (process.env.DATABASE_URL) {
    const works = await transaction(
      (sql) =>
        sql`select slug from gallery_artworks where status='published' and visibility='public' order by slug`,
    );
    for (const work of works)
      pages.push({ url: absoluteUrl("/gallery/" + work.slug + "/")! });
  }
  return pages;
}
