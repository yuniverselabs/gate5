# The Span Between

Gate Five and The Other Shore are browser-based interactive artworks. The Next.js App Router serves both installations, the public Gallery, and the private Observatory and Relay. Postgres holds the platform records, expiring operator sessions and private image bytes. An image can be requested through its public route only while its artwork is published.

## Run locally

Use Node 22 and npm. Run `npm ci`, then `npm run dev`. Open http://localhost:5555. The public installations work independently of the database. To review the private platform, copy `.env.example` to `.env.local`, set a **development or Preview** Postgres connection string and run:

```sh
npm run db:migrate
npm run db:owner -- myusername
```

The owner command prints the generated password once in your terminal. Sign in at `/observatory/`. The server closes external Relay access unless the server-only environment setting is explicitly enabled. Keep it closed for launch. Application-level ingestion, publication and outbound controls also default to paused.

## Verification

`npm run validate` checks lint, types, frontend tests and the production build. After building, run `npm run test:platform` with a working local PostgreSQL distribution (set `PG_BIN` to its bin directory if necessary). This test creates and removes its own cluster and uses authenticated synthetic records. Add `-- --visual` for the local Chrome layout and visitor journey checks.

To import rights-cleared artwork privately, run `npm run art:import -- first-study /absolute/path/to/source.png`. This creates private WebP versions named `first-study` and `first-study-thumb`. Enter those keys in a Gallery draft, review permission, then publish through the Observatory. Images up to 24 megapixels are decoded and re-encoded without the original metadata. Public full images and thumbnails are each limited to 4 MB. Withdraw the work to revoke future requests to its page and both image sizes. Previously downloaded copies remain with their recipients.

See the [Vercel setup and release guide](docs/vercel-release.md) for staging, migration, domain setup and promotion.

The [launch decision](docs/launch-go-no-go.md) tracks what still needs verification in your account.

## Safe Public launch mode

The final launch pass adds server-enforced System Gates, a master external-agent pause, expiring single-use invitations, scoped agent states, per-minute/hour/day and global limits, separate response approval and send actions, and an auditable deterministic Translator. External Relay access remains closed by default.

The Other Shore version 2 renderer combines deterministic flow fields, growth, orbitals, Fibonacci fragments, traces, and light around an independent Third Structure. It supports High, Balanced, and Low modes, reduced motion, WebGL2, Canvas 2D, and a text fallback without runtime network or AI calls.

See [System Gates](docs/system-gates.md), [agent launch security](docs/agent-launch-security.md), [Translator verification](docs/translator-verification.md), [generative art v2](docs/generative-art-v2.md), and the [pilot plan](docs/launch-pilot.md).
