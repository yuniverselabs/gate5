#!/usr/bin/env bash
set -euo pipefail

if [[ -d backend ]]; then
  echo "The static-only FTPS uploader is disabled for the PHP/SQLite platform. Review release/ and docs/platform-operations.md before an owner-approved deployment." >&2
  exit 1
fi

required_variables=(CPANEL_FTP_HOST CPANEL_FTP_USER CPANEL_FTP_PATH LFTP_PASSWORD)
for variable_name in "${required_variables[@]}"; do
  if [[ -z "${!variable_name:-}" ]]; then
    echo "Missing required deployment value: ${variable_name}" >&2
    exit 1
  fi
done

if [[ ! "$CPANEL_FTP_HOST" =~ ^[A-Za-z0-9.-]+$ ]]; then
  echo "CPANEL_FTP_HOST must be a server hostname without a protocol or path." >&2
  exit 1
fi

if [[ ! "$CPANEL_FTP_PATH" =~ ^\.?/?[A-Za-z0-9._/-]*$ ]] \
  || [[ "$CPANEL_FTP_PATH" == "/" ]] \
  || [[ "$CPANEL_FTP_PATH" == *".."* ]]; then
  echo "CPANEL_FTP_PATH is unsafe." >&2
  exit 1
fi

deployment_path="${CPANEL_FTP_PATH#/}"
if [[ "$deployment_path" == "." ]]; then
  echo "Using the root of the dedicated, /gatefive/-scoped FTP account."
elif [[ "$deployment_path" != "gatefive" && "$deployment_path" != */gatefive ]]; then
  echo "Refusing to deploy outside a directory named gatefive. Use a path such as public_html/gatefive, or '.' only for an FTP account jailed to that directory." >&2
  exit 1
fi

for required_file in out/index.html out/404.html out/.htaccess out/privacy/index.html out/terms/index.html; do
  if [[ ! -s "$required_file" ]]; then
    echo "Static export is incomplete: ${required_file} is missing or empty." >&2
    exit 1
  fi
done

npm run verify:hostgator

echo "Uploading Gate Five to ${CPANEL_FTP_HOST}:${deployment_path} over explicit FTPS."
echo "The upload updates generated files and does not delete unrelated remote files."

lftp --user "$CPANEL_FTP_USER" --env-password "ftp://${CPANEL_FTP_HOST}" <<LFTP_COMMANDS
set cmd:fail-exit true
set net:max-retries 2
set net:timeout 20
set ftp:ssl-force true
set ftp:ssl-protect-data true
set ssl:verify-certificate true
cd "$deployment_path"
mirror --reverse --parallel=2 --verbose=1 out .
put -O . out/.htaccess
cls -1 index.html .htaccess _next
bye
LFTP_COMMANDS

echo "Gate Five HostGator upload finished."
