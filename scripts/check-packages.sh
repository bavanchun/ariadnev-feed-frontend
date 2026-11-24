#!/usr/bin/env bash
# Check every resolved package against the shared policy lists.
#
#   1. A package whose name is on the npm deny list fails, at every version.
#   2. A package whose licence is not on the allow list fails. Packages reachable from
#      `dependencies` are linked into the shipped code and are held to the [library] tier,
#      decided per name and version (a name can be a library at one version and a tool at
#      another); the rest are tools that only run during development and build, held to the
#      [standalone] tier.
#
# Usage: scripts/check-packages.sh
#   POLICY_DIR  directory holding the policy lists (default: .policy)
#
# Licence expressions follow SPDX precedence and grouping. WITH needs approval for both
# the base licence and the exact combination. Unknown or malformed expressions fail.
# Needs Node.js, pnpm, jq and awk. Exit 0 = clean, 1 = violations printed.
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
cd "$root"
policy=${POLICY_DIR:-.policy}

for f in licences-allowed.txt licences-denied.txt packages-denied.txt; do
  [ -f "$policy/$f" ] || {
    echo "check-packages: $policy/$f not found" >&2
    exit 1
  }
done
command -v jq >/dev/null || {
  echo "check-packages: jq is required" >&2
  exit 1
}

# Preserve entire policy entries, including WITH combinations.
section() {
  awk -v want="$1" '
    { sub(/#.*/, "") }
    NF == 0 { next }
    $1 ~ /^\[/ { current = $1; next }
    want == "" || current == "[" want "]" { $1 = $1; print }
  ' "$2" | jq -R . | jq -s .
}

library=$(section library "$policy/licences-allowed.txt")
standalone=$(section standalone "$policy/licences-allowed.txt")
denied=$(section npm "$policy/packages-denied.txt")
denied_licences=$(section "" "$policy/licences-denied.txt")

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
pnpm licenses list --json >"$tmp/all.json"
pnpm licenses list --prod --json >"$tmp/prod.json"

# Flatten pnpm's { "<licence>": [ { name, versions } ] } into one record per package.
flatten() {
  jq '[to_entries[] | .key as $licence | .value[] | {name, licence: $licence, versions}]' "$1"
}
flatten "$tmp/all.json" >"$tmp/all-flat.json"
flatten "$tmp/prod.json" | jq '[.[] | .name as $n | .versions[] | "\($n)@\(.)"] | unique' >"$tmp/prod-versions.json"

node scripts/check-package-policy.js "$tmp/all-flat.json" "$tmp/prod-versions.json" \
  "$library" "$standalone" "$denied" "$denied_licences" | sort -u >"$tmp/violations.txt"

total=$(jq 'length' "$tmp/all-flat.json")
if [ -s "$tmp/violations.txt" ]; then
  echo "check-packages: violations among $total resolved packages:" >&2
  sed 's/^/  /' "$tmp/violations.txt" >&2
  exit 1
fi
echo "check-packages: $total resolved packages pass the name deny list and the licence allow list"
