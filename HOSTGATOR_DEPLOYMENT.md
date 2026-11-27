# HostGator deployment status

> Historical record of the PHP/SQLite implementation. For the current Next.js release, use the [Vercel guide](docs/vercel-release.md).

The old static-only `out/` upload instructions and FTPS workflow are disabled. They would not install the PHP API, private SQLite source, or live Gallery renderer, and could replace the live Gallery with the static empty state.

The current full platform release is built with:

```bash
npm run validate
npm run test:backend
npm run package:platform
```

Review `release/` and follow [platform operations](docs/platform-operations.md). The release spans `public_html/gatefive/`, `public_html/gatefive-api/`, and account-home `.gatefive-backend/`, plus owner-created private config and SQLite data. No automatic multi-directory deployment is configured. The owner must verify the actual host and explicitly approve deployment before files are uploaded.
