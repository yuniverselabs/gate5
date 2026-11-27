import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";

const exportRoot = "out";
const basePath = "/gatefive";
const requiredFiles = [
  "index.html",
  "404.html",
  ".htaccess",
  "about/index.html",
  "how-it-works/index.html",
  "gallery/index.html",
  "privacy/index.html",
  "terms/index.html",
  "accessibility/index.html",
  "robots.txt",
  "sitemap.xml",
  "llms.txt",
];

for (const file of requiredFiles) {
  assert.ok(existsSync(join(exportRoot, file)), `Missing HostGator export file: ${file}`);
}

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

const files = walk(exportRoot);
const relativeFiles = files.map((file) => relative(exportRoot, file));
for (const privatePrefix of ["api/"]) {
  assert.ok(!relativeFiles.some((file) => file.startsWith(privatePrefix)), `Unexpected private or later-phase route in static export: ${privatePrefix}`);
}
const forbiddenNames = /(^|\/)(?:\.env(?:\.|$)|\.git(?:\/|$)|package(?:-lock)?\.json$)|\.(?:map|ts|tsx|scss)$/i;
const executableExtensions = new Set([".php", ".phtml", ".phar", ".cgi", ".pl", ".py", ".rb", ".sh"]);

assert.equal(relativeFiles.filter((file) => forbiddenNames.test(file)).length, 0, "Source, source maps, secrets, or package metadata leaked into out/.");
assert.equal(relativeFiles.filter((file) => executableExtensions.has(extname(file).toLowerCase())).length, 0, "Executable server files are not permitted in Gate Five.");

const htaccess = readFileSync(join(exportRoot, ".htaccess"), "utf8");
for (const expected of [
  "Options -Indexes -MultiViews",
  "<LimitExcept GET HEAD>",
  "Content-Security-Policy",
  "frame-ancestors 'none'",
  "X-Content-Type-Options \"nosniff\"",
  "Strict-Transport-Security",
  "php[0-9]?",
]) {
  assert.ok(htaccess.includes(expected), `.htaccess is missing: ${expected}`);
}

const htmlFiles = files.filter((file) => extname(file) === ".html");
const assetPattern = /<(?:script|img)\b[^>]*\bsrc=["']([^"']+)["']|<link\b[^>]*\b(?:href)=["']([^"']+)["'][^>]*>/gi;
for (const htmlFile of htmlFiles) {
  const html = readFileSync(htmlFile, "utf8");
  for (const match of html.matchAll(assetPattern)) {
    const asset = match[1] ?? match[2];
    if (!asset || asset.startsWith("data:") || asset.startsWith("#")) continue;
    if (/^https?:\/\//i.test(asset)) {
      const url = new URL(asset);
      assert.equal(url.origin, "https://dawnoftalos.com", `${relative(exportRoot, htmlFile)} loads an external runtime asset: ${asset}`);
      continue;
    }
    if (!asset.startsWith(basePath)) continue;
    const localAsset = asset.slice(basePath.length).split(/[?#]/, 1)[0];
    if (!localAsset || localAsset.endsWith("/")) continue;
    assert.ok(existsSync(join(exportRoot, localAsset)), `${relative(exportRoot, htmlFile)} references missing asset: ${asset}`);
  }
}

const home = readFileSync(join(exportRoot, "index.html"), "utf8");
const stylesheet = home.match(/href=["'](\/gatefive\/_next\/static\/css\/[^"']+\.css)["']/)?.[1];
assert.ok(stylesheet, "Home page does not reference a /gatefive/ production stylesheet.");
assert.ok(statSync(join(exportRoot, stylesheet.slice(basePath.length))).size > 0, "Generated stylesheet is empty.");

console.log(`HostGator package verified: ${files.length} static files, no server executables, no source maps or secret files, and directory security rules present.`);
