#!/usr/bin/env bash
# Prepares the development environment. Safe to run repeatedly.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."

npm ci

npx playwright install-deps chromium

# Playwright's CDN may be unreachable, so fall back to the same build
# from Google's official Chrome for Testing bucket.
if ! npx playwright install --only-shell chromium; then
  plan=$(npx playwright install --dry-run --only-shell chromium | grep -A2 '^Chrome Headless Shell')
  version=$(sed -nE 's/^Chrome Headless Shell ([0-9.]+) .*/\1/p' <<<"$plan")
  target=$(sed -nE 's/^ *Install location: +//p' <<<"$plan")
  [[ -n "$version" && -n "$target" ]]
  if [[ ! -f "$target/INSTALLATION_COMPLETE" ]]; then
    command -v unzip >/dev/null || sudo apt-get install -y unzip
    archive=$(mktemp)
    trap 'rm -f "$archive"' EXIT
    curl -fsSL --retry 3 -o "$archive" \
      "https://storage.googleapis.com/chrome-for-testing-public/$version/linux64/chrome-headless-shell-linux64.zip"
    mkdir -p "$target"
    unzip -qo "$archive" -d "$target"
    touch "$target/INSTALLATION_COMPLETE"
  fi
fi

npm run build
