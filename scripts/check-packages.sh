#!/usr/bin/env bash
# Check every resolved package against the shared policy lists.
#
#   1. A package whose name is on the npm deny list fails, at every version.
#   2. A package whose licence is not on the allow list fails. Packages reachable from
#      `dependencies` are linked into the shipped code and are held to the [library] tier;
#      the rest are tools that only run during development and build, held to the
#      [standalone] tier.
#
# Usage: scripts/check-packages.sh
#   POLICY_DIR  directory holding the policy lists (default: .policy)
#
# Licence expressions: an OR passes when one alternative passes, an AND needs every part to
# pass, and `X WITH <exception>` is judged by X. A package without a licence fails.
# Needs pnpm, jq and awk. Exit 0 = clean, 1 = violations printed.
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
cd "$root"
policy=${POLICY_DIR:-.policy}

for f in licences-allowed.txt packages-denied.txt; do
  [ -f "$policy/$f" ] || {
    echo "check-packages: $policy/$f not found" >&2
    exit 1
  }
done
command -v jq >/dev/null || {
  echo "check-packages: jq is required" >&2
  exit 1
}

# Print the entries of one [section] of a policy list, skipping comments and blank lines.
section() {
  awk -v want="[$1]" '
    /^\[/ { current = $1; next }
    /^#/ || NF == 0 { next }
    current == want { print $1 }
  ' "$2" | jq -R . | jq -s .
}

library=$(section library "$policy/licences-allowed.txt")
standalone=$(section standalone "$policy/licences-allowed.txt")
denied=$(section npm "$policy/packages-denied.txt")

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
pnpm licenses list --json >"$tmp/all.json"
pnpm licenses list --prod --json >"$tmp/prod.json"

# Flatten pnpm's { "<licence>": [ { name, versions } ] } into one record per package.
flatten() {
  jq '[to_entries[] | .key as $licence | .value[] | {name, licence: $licence, versions}]' "$1"
}
flatten "$tmp/all.json" >"$tmp/all-flat.json"
flatten "$tmp/prod.json" | jq '[.[].name] | unique' >"$tmp/prod-names.json"

jq -r \
  --argjson library "$library" \
  --argjson standalone "$standalone" \
  --argjson denied "$denied" \
  --slurpfile prod "$tmp/prod-names.json" '
  def deny_hit($name):
    ($name | ascii_downcase) as $n
    | any($denied[]; (ascii_downcase) as $d
        | if ($d | endswith("*")) then ($n | startswith($d | rtrimstr("*"))) else $n == $d end);

  def licence_ok($expr; $allowed):
    ($expr | gsub("[()]"; "") | gsub("^\\s+|\\s+$"; "")) as $e
    | any($e | split(" OR ")[];
        all(split(" AND ")[]; (split(" WITH ")[0] | gsub("^\\s+|\\s+$"; "")) as $id | $allowed | index($id) != null));

  ($prod[0]) as $prod_names
  | .[]
  | . as $pkg
  | (if ($prod_names | index($pkg.name)) != null then "library" else "standalone" end) as $tier
  | (if $tier == "library" then $library else $standalone end) as $allowed
  | (if deny_hit($pkg.name) then "denied package name" else empty end),
    (if licence_ok($pkg.licence; $allowed) then empty
     else "licence \($pkg.licence) is not on the \($tier) list" end)
  | "\($pkg.name)@\($pkg.versions | join(",")): \(.)"
' "$tmp/all-flat.json" | sort -u >"$tmp/violations.txt"

total=$(jq 'length' "$tmp/all-flat.json")
if [ -s "$tmp/violations.txt" ]; then
  echo "check-packages: violations among $total resolved packages:" >&2
  sed 's/^/  /' "$tmp/violations.txt" >&2
  exit 1
fi
echo "check-packages: $total resolved packages pass the name deny list and the licence allow list"
