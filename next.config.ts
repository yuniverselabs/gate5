import type { NextConfig } from "next";
import { basePath } from "./site.config.mjs";

const config: NextConfig = {
  basePath,
  trailingSlash: true,
  poweredByHeader: false,
  // Gallery renditions are generated on import and authorized on every read.
  images: { unoptimized: true, localPatterns: [], remotePatterns: [] },
  async rewrites() {
    return [
      { source: "/gatefive-api/:path*", destination: "/api/platform/:path*" },
    ];
  },
  async headers() {
    const development = process.env.NODE_ENV === "development";
    const csp = [
      "default-src 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "style-src 'self' 'unsafe-inline'",
      "script-src 'self' 'unsafe-inline'" +
        (development ? " 'unsafe-eval'" : ""),
      "connect-src 'self'" + (development ? " ws:" : ""),
    ].join("; ");
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Frame-Options", value: "DENY" },
          ...(process.env.VERCEL_ENV === "preview"
            ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]
            : []),
        ],
      },
    ];
  },
};
export default config;
