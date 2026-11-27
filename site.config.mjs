export const DEFAULT_SITE_URL = "https://dawnoftalos.com/gatefive";

/** @param {string | undefined} value */
export function parseSiteUrl(value) {
  if (!value?.trim()) return undefined;
  const url = new URL(value.trim());
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || url.hostname === "localhost" || url.hostname.endsWith(".invalid") || url.hostname === "example.com" || !/^\/(?:[a-zA-Z0-9_-]+\/?)*$/.test(url.pathname)) {
    throw new Error("NEXT_PUBLIC_SITE_URL must be the real HTTPS site URL, optionally with a directory, and no credentials, query, or fragment.");
  }
  return url.toString().replace(/\/$/, "");
}

export const siteUrl = process.env.VERCEL_ENV === "preview" ? undefined : parseSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const productionBasePath = basePath;
/** @param {string} path */
export const publicPath = (path) => basePath + path;
/** @param {string} path */
export const absoluteUrl = (path) => siteUrl ? siteUrl + path : undefined;
