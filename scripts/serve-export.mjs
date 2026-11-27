import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";

const exportRoot = resolve("out");
const basePath = "/gatefive";
const port = Number.parseInt(process.env.GATE_FIVE_PORT ?? "5555", 10);
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
};

if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  throw new Error("GATE_FIVE_PORT must be an integer from 1024 through 65535.");
}
if (!existsSync(join(exportRoot, "index.html"))) {
  throw new Error("The static export is missing. Run npm run build first.");
}

const securityHeaders = {
  "Content-Security-Policy": "default-src 'self'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'; object-src 'none'; img-src 'self' data: blob:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; frame-src 'none'; media-src 'none'; manifest-src 'self'; worker-src 'self' blob:",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Permissions-Policy": "accelerometer=(), ambient-light-sensor=(), autoplay=(), camera=(), display-capture=(), encrypted-media=(), fullscreen=(self), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), midi=(), payment=(), picture-in-picture=(), publickey-credentials-get=(), screen-wake-lock=(), serial=(), usb=(), web-share=(), xr-spatial-tracking=(), browsing-topics=()",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "X-XSS-Protection": "0",
};

function sendFile(request, response, file, status = 200) {
  const extension = extname(file).toLowerCase();
  const cacheControl = file.includes(`${sep}_next${sep}static${sep}`)
    ? "public, max-age=31536000, immutable"
    : extension === ".html" || extension === ".txt" || extension === ".xml"
      ? "no-cache"
      : "public, max-age=3600";
  response.writeHead(status, {
    ...securityHeaders,
    "Cache-Control": cacheControl,
    "Content-Type": contentTypes[extension] ?? "application/octet-stream",
  });
  if (request.method === "HEAD") response.end();
  else createReadStream(file).pipe(response);
}

const server = createServer((request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { ...securityHeaders, Allow: "GET, HEAD" }).end();
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
  } catch {
    response.writeHead(400, securityHeaders).end("Bad request.");
    return;
  }

  if (pathname === "/") {
    response.writeHead(302, { ...securityHeaders, Location: `${basePath}/` }).end();
    return;
  }
  if (pathname === basePath) {
    response.writeHead(308, { ...securityHeaders, Location: `${basePath}/` }).end();
    return;
  }
  if (!pathname.startsWith(`${basePath}/`)) {
    sendFile(request, response, join(exportRoot, "404.html"), 404);
    return;
  }

  const relativePath = pathname.slice(basePath.length);
  if (relativePath.split("/").some((segment) => segment.startsWith("."))) {
    sendFile(request, response, join(exportRoot, "404.html"), 404);
    return;
  }
  let file = resolve(exportRoot, `.${relativePath}`);
  if (file !== exportRoot && !file.startsWith(`${exportRoot}${sep}`)) {
    response.writeHead(403, securityHeaders).end("Forbidden.");
    return;
  }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  if (!existsSync(file) || !statSync(file).isFile()) {
    sendFile(request, response, join(exportRoot, "404.html"), 404);
    return;
  }
  sendFile(request, response, file);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Gate Five production export: http://localhost:${port}${basePath}/`);
});
