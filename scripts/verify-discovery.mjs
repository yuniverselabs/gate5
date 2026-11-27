import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());
const { siteUrl: origin, publicPath, absoluteUrl } = await import("../site.config.mjs");
if (process.argv.includes("--release")) assert.ok(origin, "Set the real NEXT_PUBLIC_SITE_URL and rebuild before release.");
const pages = ["", "gate-five", "the-other-shore", "gallery", "how-it-works", "about", "privacy", "terms", "accessibility"];
const titles = new Set();
for (const path of pages) {
  const html = readFileSync(`out/${path ? `${path}/` : ""}index.html`, "utf8");
  const document = new JSDOM(html).window.document;
  assert.equal(document.documentElement.lang, "en");
  assert.equal(document.querySelectorAll("h1").length, 1, `${path}: one main heading`);
  const title = document.querySelector("title")?.textContent;
  assert.ok(title && !titles.has(title), `${path}: unique title`);
  titles.add(title);
  assert.ok(document.querySelector('meta[name="description"]')?.content);
  assert.ok(document.querySelector(`a[href="${publicPath("/about/")}"]`), `${path}: crawlable About link`);
  if (origin) {
    const url = absoluteUrl(path ? `/${path}/` : "/");
    assert.equal(document.querySelector('link[rel="canonical"]')?.href, url, `${path}: self canonical`);
    assert.equal(document.querySelector('meta[property="og:url"]')?.content, url);
    assert.equal(document.querySelector('meta[property="og:image"]')?.content, absoluteUrl("/social-card.png"));
    assert.ok(!document.querySelector('meta[name="robots"]')?.content.includes("noindex"));
  } else {
    assert.equal(document.querySelector('link[rel="canonical"]'), null);
    assert.ok(document.querySelector('meta[name="robots"]')?.content.includes("noindex"));
  }
  assert.ok(!/ferrari|ferarri/i.test(html), `${path}: no internal codename`);
  if (path === "gate-five") {
    const data = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent);
    assert.equal(data["@type"], "VisualArtwork");
    if (origin) assert.equal(data.url, absoluteUrl("/gate-five/"));
    assert.equal(document.querySelector('noscript a')?.getAttribute("href"), publicPath("/about/"));
  }
  if (path === "the-other-shore") assert.ok(document.body.textContent.includes("simulated interaction events only"));
  if (path === "gallery") assert.ok(document.body.textContent.includes("The collection has not begun."));
  if (path === "about") assert.equal(document.querySelectorAll("main ol li").length, 5, "All gates available without JavaScript");
}
const robots = readFileSync("out/robots.txt", "utf8");
const sitemap = readFileSync("out/sitemap.xml", "utf8");
const agentText = readFileSync("out/llms.txt", "utf8");
assert.ok(agentText.includes("Gate 5: Return remains possible"));
assert.ok(!/ferrari|ferarri|debug=true|kiosk=true|sessionId/i.test(agentText));
if (origin) {
  assert.ok(robots.includes(`Sitemap: ${absoluteUrl("/sitemap.xml")}`));
  assert.equal((sitemap.match(/<loc>/g) ?? []).length, pages.length);
  for (const path of pages) assert.ok(sitemap.includes(absoluteUrl(path ? `/${path}/` : "/")));
} else {
  assert.ok(robots.includes("Disallow: /"));
  assert.ok(!sitemap.includes("<loc>"));
}
const png = readFileSync("out/social-card.png");
assert.equal(png.subarray(1, 4).toString(), "PNG");
assert.equal(png.readUInt32BE(16), 1200);
assert.equal(png.readUInt32BE(20), 630);
console.log(`Discovery export verified: ${pages.length} HTML pages, artwork JSON-LD, crawler files, agent text, 1200 × 630 PNG. ${origin ? "Production URLs configured." : "Public indexing pending NEXT_PUBLIC_SITE_URL."}`);
