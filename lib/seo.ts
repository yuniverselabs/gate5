import type { Metadata } from "next";
import { PUBLIC_PAGES, SITE_DESCRIPTION, SITE_NAME } from "@/lib/siteContent";
import { absoluteUrl, siteUrl } from "@/site.config.mjs";
export { absoluteUrl, siteUrl, publicPath, parseSiteUrl } from "@/site.config.mjs";

export function pageMetadata(path: typeof PUBLIC_PAGES[number]["path"]): Metadata {
  const page = PUBLIC_PAGES.find((entry) => entry.path === path)!;
  const url = absoluteUrl(path);
  const image = absoluteUrl("/social-card.png");
  return {
    title: page.title,
    description: page.description,
    ...(url ? { alternates: { canonical: url } } : {}),
    robots: siteUrl ? { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } : { index: false, follow: false },
    openGraph: {
      type: "website", locale: "en_US", siteName: SITE_NAME,
      title: page.title, description: page.description, ...(url ? { url } : {}),
      ...(image ? { images: [{ url: image, width: 1200, height: 630, alt: "The Span Between: Gate Five — an example bridge with supported spans and an intentional gap between two shores" }] } : {}),
    },
    twitter: { card: "summary_large_image", title: page.title, description: page.description, ...(image ? { images: [image] } : {}) },
  };
}

export function artworkStructuredData() {
  return {
    "@context": "https://schema.org",
    "@type": "VisualArtwork",
    ...(siteUrl ? { "@id": absoluteUrl("/gate-five/#artwork"), url: absoluteUrl("/gate-five/"), image: absoluteUrl("/social-card.png"), mainEntityOfPage: absoluteUrl("/gate-five/") } : {}),
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    artform: "Interactive generative digital art",
    artMedium: "Browser-based Canvas artwork",
    inLanguage: "en",
    isAccessibleForFree: true,
    about: ["Evidence", "Independent review", "Public agency", "Reversibility", "Decision-making under uncertainty"],
  };
}

export function serializeStructuredData(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
