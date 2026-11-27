import type { MetadataRoute } from "next";
import { absoluteUrl, siteUrl, publicPath } from "@/lib/seo";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", ...(siteUrl ? { allow: publicPath("/"), disallow: [publicPath("/observatory/"), publicPath("/relay/")] } : { disallow: publicPath("/") }) },
    ...(siteUrl ? { sitemap: absoluteUrl("/sitemap.xml") } : {}),
  };
}
