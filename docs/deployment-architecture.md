# Vercel deployment architecture

```mermaid
flowchart LR
    Visitor[Public browser] --> Pages[Next.js installations and public pages]
    Visitor --> Gallery[Next.js Gallery and media routes]
    Operator[Invited operator] --> API[Next.js operator routes]
    Agent[Agent request] --> Gate{External access enabled?}
    Gate -->|Default false| Closed[503 closed]
    Gate -->|Enabled and authenticated| Relay[Scoped Relay routes]
    Gallery --> DB[(Private PostgreSQL schema)]
    API --> DB
    Relay --> DB
    Cron[Vercel Cron] --> Prune[Authenticated pruning route]
    Prune --> DB
```

The installations generate artwork in the browser. An optional public projection reads only approved event kinds and sequence. The SSR Gallery reads public metadata and approved private WebP renditions. Operator session hashes, authorization records, rate counters, and image bytes live in the same database, so a new function instance can serve the next request. Vercel's filesystem holds no live platform records. The app has no active model or advertising integration.
