import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const release = 'release';
assert.ok(existsSync('out/index.html'), 'Run npm run build first.');
rmSync(release, { recursive: true, force: true });
mkdirSync(join(release, 'public_html'), { recursive: true });
cpSync('out', join(release, 'public_html', 'gatefive'), { recursive: true });
const galleryRoot = join(release, 'public_html', 'gatefive', 'gallery');
rmSync(join(galleryRoot, 'index.html'));
for (const entry of readdirSync(galleryRoot)) if (entry.endsWith('.txt')) rmSync(join(galleryRoot, entry));
cpSync('backend/public-gallery/index.php', join(galleryRoot, 'index.php'));
cpSync('backend/deployment/gallery.htaccess', join(galleryRoot, '.htaccess'));
const robotsPath = join(release, 'public_html', 'gatefive', 'robots.txt');
writeFileSync(robotsPath, readFileSync(robotsPath, 'utf8') + '\nSitemap: https://dawnoftalos.com/gatefive/gallery/sitemap.xml\n');
const staticRulesPath = join(release, 'public_html', 'gatefive', '.htaccess');
const staticRules = readFileSync(staticRulesPath, 'utf8').replace('php[0-9]?|phtml', 'phtml');
assert.notEqual(staticRules, readFileSync(staticRulesPath, 'utf8'), 'Static rules could not be adapted for the Gallery renderer.');
writeFileSync(staticRulesPath, `${staticRules}\n<IfModule mod_rewrite.c>\n  RewriteEngine On\n  RewriteRule ^(?!gallery/index\\.php$).*\\.php[0-9]?$ - [F,L,NC]\n</IfModule>\n`);
mkdirSync(join(release, 'public_html', 'gatefive-api'), { recursive: true });
cpSync('backend/public/index.php', join(release, 'public_html', 'gatefive-api', 'index.php'));
cpSync('backend/deployment/.htaccess', join(release, 'public_html', 'gatefive-api', '.htaccess'));
mkdirSync(join(release, 'private', '.gatefive-backend'), { recursive: true });
for (const name of ['src', 'migrations', 'bin']) cpSync(join('backend', name), join(release, 'private', '.gatefive-backend', name), { recursive: true });

const walk = (path) => readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
  const child = join(path, entry.name);
  return entry.isDirectory() ? walk(child) : [child];
});
const staticRoot = join(release, 'public_html', 'gatefive');
const apiRoot = join(release, 'public_html', 'gatefive-api');
assert.deepEqual(walk(staticRoot).filter((file) => file.endsWith('.php')).map((file) => relative(staticRoot, file)), ['gallery/index.php'], 'Unexpected PHP inside the installation.');
assert.deepEqual(readdirSync(galleryRoot).sort(), ['.htaccess', 'index.php'], 'Static Gallery fallback artifacts must not shadow the live renderer.');
assert.deepEqual(walk(apiRoot).map((file) => relative(apiRoot, file)).sort(), ['.htaccess', 'index.php']);
assert.ok(readFileSync(join(apiRoot, 'index.php'), 'utf8').includes("/.gatefive-backend"));
assert.ok(statSync(join(release, 'private', '.gatefive-backend', 'src', 'app.php')).size > 0);
assert.ok(!walk(release).some((file) => /\.gatefive-config\.php$|\.sqlite(?:-wal|-shm)?$/.test(file)), 'Release contains live secrets or database.');
console.log('Full platform package prepared: static site, isolated API front controller, and private PHP source. No secrets or database included.');
