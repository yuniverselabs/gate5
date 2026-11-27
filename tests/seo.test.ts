import { afterEach, describe, expect, it, vi } from "vitest";
import { parseSiteUrl, serializeStructuredData } from "@/lib/seo";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("public discovery", () => {
  it("does not invent a domain and rejects unsafe canonical origins", () => {
    expect(parseSiteUrl(undefined)).toBeUndefined();
    expect(parseSiteUrl("https://dawnoftalos.com/gatefive/")).toBe(
      "https://dawnoftalos.com/gatefive",
    );
    for (const value of [
      "http://gatefive.test",
      "https://user:pass@gatefive.test",
      "https://gatefive.test/?note=private",
      "https://example.com",
    ]) {
      expect(() => parseSiteUrl(value)).toThrow();
    }
  });

  it("keeps unconfigured builds out of search", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.resetModules();
    const { pageMetadata } = await import("@/lib/seo");
    const { default: robots } = await import("@/app/robots");
    const { default: sitemap } = await import("@/app/sitemap");
    expect(pageMetadata("/").robots).toEqual({ index: false, follow: false });
    expect(pageMetadata("/").alternates).toBeUndefined();
    expect(robots().rules).toEqual({ userAgent: "*", disallow: "/" });
    expect(await sitemap()).toEqual([]);
  });

  it("uses one production origin for distinct canonicals, sitemap, preview and agent links", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://dawnoftalos.com/gatefive");
    vi.resetModules();
    const { pageMetadata, artworkStructuredData } = await import("@/lib/seo");
    const { default: sitemap } = await import("@/app/sitemap");
    const { default: robots } = await import("@/app/robots");
    const { GET } = await import("@/app/llms.txt/route");
    expect(pageMetadata("/about/").alternates?.canonical).toBe(
      "https://dawnoftalos.com/gatefive/about/",
    );
    expect((await sitemap()).map(({ url }) => url)).toEqual([
      "https://dawnoftalos.com/gatefive/",
      "https://dawnoftalos.com/gatefive/gate-five/",
      "https://dawnoftalos.com/gatefive/the-other-shore/",
      "https://dawnoftalos.com/gatefive/gallery/",
      "https://dawnoftalos.com/gatefive/agents/",
      "https://dawnoftalos.com/gatefive/how-it-works/",
      "https://dawnoftalos.com/gatefive/about/",
      "https://dawnoftalos.com/gatefive/privacy/",
      "https://dawnoftalos.com/gatefive/terms/",
      "https://dawnoftalos.com/gatefive/accessibility/",
    ]);
    expect(robots().sitemap).toBe(
      "https://dawnoftalos.com/gatefive/sitemap.xml",
    );
    expect(robots().rules).toEqual({
      userAgent: "*",
      allow: "/",
      disallow: ["/observatory/", "/relay/"],
    });
    expect(artworkStructuredData().image).toBe(
      "https://dawnoftalos.com/gatefive/social-card.png",
    );
    const text = await GET().text();
    expect(text).toContain("https://dawnoftalos.com/gatefive/about/");
    expect(text).toContain("Gate 5: Return remains possible");
    expect(text).not.toMatch(
      /ferrari|ferarri|sessionId|structuralIntegrity|kiosk=true|debug=true/i,
    );
  });

  it("prevents JSON-LD text from closing the script element", () => {
    const serialized = serializeStructuredData({
      name: "</script><script>alert(1)</script>",
    });
    expect(serialized).not.toContain("<");
    expect(JSON.parse(serialized).name).toBe(
      "</script><script>alert(1)</script>",
    );
  });
});
