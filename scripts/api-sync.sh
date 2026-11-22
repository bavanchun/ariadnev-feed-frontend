#!/usr/bin/env bash
# Replace the committed OpenAPI contract with the one the backend publishes on its develop branch,
# record where it came from, and regenerate the client.
#
# Usage: scripts/api-sync.sh
#   BACKEND_DIR  path of the backend clone (default: ../backend next to this repo)
#
# The contract is read from the git object of origin/develop with `git show`, never from the
# backend's working tree, so uncommitted or local-branch changes cannot leak into this repo.
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
backend=${BACKEND_DIR:-$root/../backend}
ref=origin/develop
contract_path=api/openapi/v1.json

if ! git -C "$backend" rev-parse --git-dir >/dev/null 2>&1; then
  echo "api-sync: $backend is not a git repository; clone the backend repo there first" >&2
  exit 1
fi

git -C "$backend" fetch origin
commit=$(git -C "$backend" rev-parse "$ref")

tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
git -C "$backend" show "$ref:$contract_path" >"$tmp"

cp "$tmp" "$root/openapi/v1.json"
sha256=$(shasum -a 256 "$root/openapi/v1.json" | cut -d' ' -f1)
printf 'source=backend\nbackend_commit=%s\nsha256=%s\n' "$commit" "$sha256" >"$root/openapi/SOURCE"

cd "$root"
pnpm api:generate

echo "api-sync: contract taken from backend $ref at $commit (sha256 $sha256)"
