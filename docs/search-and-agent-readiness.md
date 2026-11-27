# Search and agent discoverability

## Implemented

- A public `/gatefive/about/` page containing the concept, all five evidence statements and conditions, practical features, privacy links, and accessibility links in static HTML.
- Unique page titles, descriptions, canonical URLs, Open Graph metadata, and social cards through one public-page registry and one configured production origin.
- `VisualArtwork` JSON-LD on the installation, matching the visible subject and About content. No invented authorship, ratings, reviews, awards, or safety certifications.
- A dedicated 1200 × 630 PNG social preview generated at build time from a fixed illustrative bridge. It contains no visitor session data and requires no remote font or image service.
- `/gatefive/sitemap.xml` generated as a static file, with only public canonical routes. Interactive query variants and session contents are not published as pages. `/gatefive/robots.txt` is an integration reference: robots rules only take effect at the domain root.
- `/gatefive/llms.txt`, generated from the same editorial text and gate definitions as the About page. This is a supplementary readable reference, not a promise of indexing or a standardized ranking signal. Link it from Dawn of Talos's root agent summary for tools that discover only a root `llms.txt`.
- Ordinary crawlable internal links and a no-JavaScript path to the full public explanation.
- No tracking dependency added.

## Configure before public release

The confirmed production URL is `https://dawnoftalos.com/gatefive/`. `site.config.mjs` is the shared source for Next's production `/gatefive` base path, canonical URLs, and static discovery files. Local development intentionally runs at `http://localhost:5555` without that prefix. `NEXT_PUBLIC_SITE_URL` can override the production URL; an explicitly empty value opts a preview build out of indexing. Rebuild after any change to the production URL because the asset and link prefix is compiled into the application.

```sh
npm run build
npm run verify:discovery -- --release
```

The verification command inspects the actual exported HTML, unique metadata, canonical identity, structured data, textual gates, crawler files, agent text, and PNG dimensions. Without `--release`, it also checks the intentional unconfigured-preview state.

Upload the contents of `out/` into the domain's `gatefive/` directory, usually `public_html/gatefive/` on HostGator. Do not upload the source project or nest the export under another `out/` directory. The exported `_next` files belong under `gatefive/_next/`. No Node server or PHP conversion is necessary to serve this application; React and Canvas continue to run in the browser. A later PHP site can serve these assets alongside PHP pages.

Use an HTTPS redirect to one preferred host, directory-style page routes, the correct content types for XML/text/PNG, and real HTTP 404 responses for missing pages. Keep the parent site's router from swallowing existing `/gatefive/` files and directories. The host's actual document root and rewrite behavior must be checked at deployment. Next's development/start servers are not the static deployment format.

Merge the extra sitemap reference from `deployment/robots.fragment.txt` into Dawn of Talos's domain-root `robots.txt`, preserving its other rules and sitemap entries. Do not replace the host's robots file with this subproject's copy. The root agent-summary addition is in `deployment/llms.fragment.txt`.

After deployment, verify the domain property and submit `https://dawnoftalos.com/gatefive/sitemap.xml` in Google Search Console and Bing Webmaster Tools. Inspect the live installation and About page. Confirm hosting/firewall rules allow search crawlers and retrieval agents to fetch public pages. `robots.txt` is a crawler instruction, not authentication. No external submission, deployment, or account setup was performed as part of this local change.

Author/artist attribution and links from the creator's site, gallery listings, and the Nacci project can add useful provenance once their exact public identities and URLs are confirmed. They should describe real relationships rather than create artificial endorsements.

## Reference basis

[Google's AI features guidance](https://developers.google.com/search/docs/appearance/ai-features) emphasizes ordinary technical eligibility, accessible text, internal links, and structured data that matches visible content. Special AI markup or text files are not required and neither indexing nor citation is guaranteed.

[Google's canonical URL guidance](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) supports consistent canonical identity across page metadata and sitemaps.

[`VisualArtwork` on Schema.org](https://schema.org/VisualArtwork) supplies a fitting description of this work without pretending it is a product review or certified assessment.

[`llms.txt`](https://llmstxt.org/) is an optional discovery proposal; it supplements the public HTML and must stay consistent with it.

## Observatory boundary

Gate Five's Observatory remains local diagnostics. The four requested visitor/security lists were found in Astrophysis's separate PHP dashboard. The user clarified that pagination should be planned for a future visitor Observatory. A tested reference implementation is prepared under `maintenance/astrophysis-pagination/`; it is not installed in either site and is excluded from the static website. Traffic alone will not populate Gate Five's lists because no collection system exists. See `docs/observatory-pagination-plan.md` for the future integration boundary.

## Verification completed

- `npm run lint`: passed.
- `npm test`: 49 tests passed across nine files.
- `npm run typecheck`: passed.
- `npm run build`: static production export passed with `/gatefive` compiled as the base path.
- `npm run verify:discovery -- --release`: passed against the exported files, using the confirmed Dawn of Talos URLs.
- `node scripts/audit-browser.mjs`: passed against a local server mounted at `/gatefive/`. Checked a 390-pixel About layout, all five gates with notes, all ten final conditions, reset storage, and kiosk/Observatory startup. No application console errors or external application requests were observed in this run.
- PHP reference pagination syntax and synthetic-data checks: passed. The prepared Astrophysis patch also passed a read-only `git apply --check` against the inspected target; it was not applied.

The social preview and mobile About screenshot were visually inspected. These checks do not assert live search indexing, HostGator deployment, multi-day gallery operation, or complete accessibility conformance. Deployment and parent-site crawler integration remain separate actions.
