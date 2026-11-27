# Gate Five security audit

Audit date: September 28, 2026

## Scope

This audit covers the Gate Five source, locked dependencies, generated `out/` package, browser network behavior, local production preview, Apache directory rules, and FTPS deployment safeguards. It does not inspect the live HostGator account, Dawn of Talos root configuration, TLS account state, other hosted applications, access logs, backups, or cPanel authentication because no server access was provided.

## Findings addressed

- Updated Next.js from 16.3.0 to 16.3.6 after the registry audit identified a critical advisory in the pinned version.
- Updated the vulnerable transitive `nanoid` and `sharp` packages through the locked dependency tree.
- Updated Vitest to 4.1.11 to clear a moderate development-tool advisory.
- Added a directory-scoped Apache policy that denies PHP and other executable files, non-read HTTP methods, dotfiles, configuration, logs, databases, source maps, and directory listings.
- Added canonical HTTPS enforcement, HSTS, CSP, clickjacking, MIME-sniffing, referrer, opener, and browser-permission controls.
- Restricted long-term immutable caching to Next’s content-hashed assets.
- Added an export verifier that rejects executable files, source maps, source files, package metadata, missing runtime assets, and unexpected runtime origins.
- Added an FTPS path guard that refuses uploads outside a directory named `gatefive`, except for an account explicitly jailed to that directory.
- Added live checks for the current build, MIME type, public routes, security headers, real 404 responses, PHP denial, and POST denial.

## Data-flow result

The browser audit completed the five-gate experience, including visitor notes, reset, kiosk, and Observatory behavior. It recorded no external application requests and no browser console errors. Gate responses and notes remain in browser `sessionStorage`; the build contains no application API, analytics, remote logger, tracking pixel, server session, or database client.

Normal HTTP requests still disclose ordinary connection data to Dawn of Talos/HostGator so files can be delivered. Host-level access and security logs are outside the application and must be governed through the hosting account and its published privacy terms.

## Package result

The verified production package contains 70 static files. It contains no PHP or other server executable, `.env` file, source map, TypeScript/SCSS source, Git metadata, or package manifest. Apache 2.4.66 accepted the generated `.htaccess` syntax in a local configuration test.

## Validation result

- ESLint: passed
- TypeScript: passed
- Vitest: 50/50 tests passed
- Next.js 16.3.6 production build: passed
- Search/agent discovery export: passed
- HostGator package verification: passed
- Full dependency audit, including development dependencies: zero known vulnerabilities
- Headless browser audit: passed at desktop, tablet, and mobile sizes; zero external requests and zero console errors
- Local production preview: `/` redirected to `/gatefive/`; home and About returned 200; unknown route returned 404; POST returned 405; security headers were present

## Residual risks and launch checks

- The CSP requires `'unsafe-inline'` for the current Next static bootstrap and styles. It still blocks third-party origins, frames, objects, forms, media, and unauthorized connections, but a future nonce/hash build pipeline would make script/style policy stricter.
- HSTS affects the entire `dawnoftalos.com` host after a browser visits Gate Five. Confirm every Dawn of Talos route works over HTTPS before deployment.
- A static child directory cannot secure a compromised cPanel account or another vulnerable site sharing that account. Use cPanel MFA, unique credentials, a jailed deployment account, ModSecurity, current backups, and prompt platform updates.
- The Dawn of Talos parent rewrite must allow the existing `/gatefive/` directory before any catch-all route.
- Run `npm run verify:production` after the real upload. Until that passes and the cPanel checklist is reviewed, remote-server protection is not verified.
