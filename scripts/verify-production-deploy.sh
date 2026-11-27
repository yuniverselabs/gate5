#!/usr/bin/env bash
set -euo pipefail

site_url="${SITE_URL:-https://dawnoftalos.com/gatefive}"
site_url="${site_url%/}"
cache_key="${GITHUB_SHA:-manual}-$(date +%s)"

stylesheet_path="$(grep -oE 'href="/gatefive/_next/static/css/[^"]+\.css"' out/index.html | head -n 1 | cut -d '"' -f 2)"
local_stylesheet="out${stylesheet_path#/gatefive}"
if [[ -z "$stylesheet_path" ]] || [[ ! -s "$local_stylesheet" ]]; then
  echo "Cannot verify production: the local exported stylesheet is missing." >&2
  exit 1
fi

temporary_directory="$(mktemp -d)"
trap 'rm -rf "$temporary_directory"' EXIT

curl --fail --silent --show-error --location \
  --retry 4 --retry-delay 3 --retry-all-errors \
  --connect-timeout 15 --max-time 45 \
  --dump-header "${temporary_directory}/page-headers.txt" \
  "${site_url}/?deployment=${cache_key}" \
  --output "${temporary_directory}/index.html"

if ! grep -Fq "$stylesheet_path" "${temporary_directory}/index.html"; then
  echo "Production is not serving this build's Gate Five home page." >&2
  exit 1
fi

for header in content-security-policy x-content-type-options x-frame-options strict-transport-security; do
  if ! grep -Eiq "^${header}:" "${temporary_directory}/page-headers.txt"; then
    echo "Production is missing the ${header} security header." >&2
    exit 1
  fi
done

curl --fail --silent --show-error --location \
  --retry 4 --retry-delay 3 --retry-all-errors \
  --connect-timeout 15 --max-time 45 \
  --dump-header "${temporary_directory}/css-headers.txt" \
  "https://dawnoftalos.com${stylesheet_path}?deployment=${cache_key}" \
  --output "${temporary_directory}/site.css"

if [[ ! -s "${temporary_directory}/site.css" ]] || ! grep -Eiq '^content-type:[[:space:]]*text/css([;[:space:]]|$)' "${temporary_directory}/css-headers.txt"; then
  echo "Production did not serve the generated stylesheet correctly." >&2
  exit 1
fi

for route in about how-it-works gallery relay observatory privacy terms accessibility robots.txt sitemap.xml llms.txt gallery/sitemap.xml; do
  if [[ "$route" == *.* ]]; then
    route_url="${site_url}/${route}"
  else
    route_url="${site_url}/${route}/"
  fi
  if ! curl --fail --silent --show-error --location --connect-timeout 15 --max-time 45 "$route_url" >/dev/null; then
    echo "Production route failed: ${route}" >&2
    exit 1
  fi
done

gallery_sitemap="$(curl --fail --silent --show-error --location --connect-timeout 15 --max-time 45 "${site_url}/gallery/sitemap.xml")"
if [[ "$gallery_sitemap" != *'<urlset '* ]]; then
  echo "Live Gallery sitemap is missing its PHP-rendered XML response." >&2
  exit 1
fi

api_status="$(curl --silent --output /dev/null --write-out '%{http_code}' "https://dawnoftalos.com/gatefive-api/operator/me")"
if [[ "$api_status" != "401" ]]; then
  echo "Private API must reject unauthenticated operator reads; received ${api_status}." >&2
  exit 1
fi

not_found_status="$(curl --silent --output /dev/null --write-out '%{http_code}' "${site_url}/security-check-${cache_key}/")"
if [[ "$not_found_status" != "404" ]]; then
  echo "Unknown paths must return 404; received ${not_found_status}." >&2
  exit 1
fi

php_status="$(curl --silent --output /dev/null --write-out '%{http_code}' "${site_url}/probe.php")"
if [[ "$php_status" != "403" && "$php_status" != "404" ]]; then
  echo "PHP probe should be denied or absent; received ${php_status}." >&2
  exit 1
fi

post_status="$(curl --silent --output /dev/null --write-out '%{http_code}' --request POST "${site_url}/")"
if [[ "$post_status" -ge 200 && "$post_status" -lt 400 ]]; then
  echo "POST should not succeed in the static Gate Five directory; received ${post_status}." >&2
  exit 1
fi

echo "Production verified: current page/assets, public documents, live Gallery sitemap, private API denial, 404 handling, security headers, PHP isolation, and static read-only methods all passed."
