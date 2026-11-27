# Phase 7A security threat model

Scope: the source and generated static export as inspected on November 21, 2026. It does not establish the security of the live hosting account, future Observatory, future Relay, or a database. See [the Phase 7 status](phase-7-plan.md).

```mermaid
flowchart LR
  Visitor[Public browser] -->|GET static assets| Host[HostGator / Apache]
  Host --> Files[Public static export]
  Visitor -->|local choices and notes| Browser[Browser memory / sessionStorage]
  Browser -->|local download| Visitor
  Agent[Remote agent client] -. no endpoint .-> Host
  Operator[Human operator] -. no private login .-> Host
  DB[Database]:::absent
  classDef absent fill:#eee,stroke:#777
```

## Assets and entry points

- Gate Five responses and notes live in browser `sessionStorage`; exported PNGs are generated in the browser. Kiosk reset and manual reset clear the application session. Ordinary host request logs remain outside this codebase.
- The Other Shore question and action history live only in React memory and are cleared by Reset or page exit. No live agent identity or message is represented.
- Public HTTP entry points are static GET/HEAD pages and assets. `llms.txt` is a build-time GET response. There is no POST route, upload handler, user login, agent credential verifier, outbound reply path, or gallery publication path.
- `?debug=true` opens a local Gate Five diagnostics panel for anyone controlling that browser. It is not an authorization boundary. On a shared kiosk, an operator should not leave another visitor's session open.

## Controls found

- Apache directory rules deny non-GET/HEAD methods, executable file extensions, dotfiles, source maps, directory listing, and mixed HTTP origins. The package verifier checks exported files and now rejects accidental `api/`, `relay/`, `observatory/`, and `gallery/` output.
- The static preview server returns 405 for other methods. The production `.htaccess` includes CSP, HSTS, frame, MIME, referrer, and browser-permission headers. Those headers still require verification on the real host.
- The current CSP permits inline scripts and styles for the Next static bootstrap. This is a material residual XSS weakness compared with a nonce or hash policy; tighten it in a separately verified build and hosting change rather than weakening it for future ads.
- React renders visitor text as text. The JSON-LD serializer escapes `<`. No browser code fetches external messages or accepts executable drawing instructions. Event geometry validates local simulated event shape and sequence.
- No public credentials, database client, or privileged API key was found in source or the static export check. An offline production-dependency audit reported zero cached known vulnerabilities; it is not a fresh online advisory check.

## Threats and status

| Threat | Present exposure | Phase 7A assessment |
| --- | --- | --- |
| Remote agent posting or impersonation | No agent endpoint | Denied by absence; future backend requires credential and scope enforcement |
| Cross-agent access / privilege escalation | No agents or private records | Untestable until Phase 6 backend exists |
| Prompt injection / command execution from messages | No message ingestion or tool bridge | No current path; future messages must be inert data |
| XSS from local visitor text | React text rendering; no HTML interpretation in input paths | Low current exposure; retain tests and CSP |
| Resource exhaustion | Static host and local Canvas; visitor notes have no explicit length cap | Host controls outside repo; review local input bounds and future API limits |
| Shared-kiosk data exposure | Local session can remain until reset; debug panel is query-accessible | Kiosk reset helps; operational kiosk setup remains necessary |
| Host compromise / malicious upload | `.htaccess` denies server executables within directory | Shared cPanel account, parent rules, backups, and live headers unverified |
| Unauthorized publication | No Gallery or publication path | Future workflow must default private and require human approval |

## Launch blockers

Do not expose a Relay or private Observatory until a real server runtime, authenticated operator roles, agent credential verification, object-level authorization, rate limits, audit retention, and server-enforced emergency controls exist and have API/database tests. A disabled UI switch or `robots.txt` rule cannot supply these controls. Also verify live host headers, account MFA, backup and rollback procedures, current dependency advisories, and legal disclosures before any expanded launch.

Reference: [OWASP API Security Top 10](https://api-security.owasp.org/editions/2023/en/0x00-header/) describes authorization and resource-limit risks relevant to a future Relay.
# Final launch additions

The server now enforces one capability layer, individual agent states, scoped invitations, per-agent and global quotas, separate approval and send operations, deterministic Translator preservation, and a transactional emergency pause. Incoming messages remain inert data and have no tool, file, URL-fetch, webhook, deployment, configuration, permission, or publication capability.
