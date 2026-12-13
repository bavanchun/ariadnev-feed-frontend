import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { expect, test } from "vitest";
import {
	findViolations,
	type PackageRecord,
	type PolicyLists,
} from "../../scripts/package-policy.ts";

// The rules are exercised in-process; one case below runs the whole script to
// prove the shell wiring (policy file sections, pnpm reports, tiers, exit code).
const lists: PolicyLists = {
	library: [
		"MIT",
		"Apache-2.0",
		"Apache-2.0 WITH LLVM-exception",
		"GPL-3.0-only WITH LLVM-exception",
		"Apache-2.0 WITH Classpath-exception-2.0",
		"BUSL-1.1",
		"BUSL-1.1+",
		"Apache-2.0 WITH Commons-Clause",
	],
	standalone: ["MIT", "Apache-2.0", "GPL-3.0-only", "LLVM-exception"],
	deniedNames: [],
	deniedLicences: ["BUSL-1.1", "Classpath-exception-2.0", "Commons-Clause"],
};

function checkLicence(expression: string, production = true) {
	return findViolations(
		[{ name: "example-package", licence: expression, versions: ["1.0.0"] }],
		new Set(production ? ["example-package@1.0.0"] : []),
		lists,
	);
}

test.each([
	"MIT OR GPL-3.0-only",
	"mit\tOR\tGPL-3.0-only",
	"GPL-3.0-only OR MIT",
	"MIT AND Apache-2.0",
	"MIT OR Apache-2.0 AND GPL-3.0-only",
	"Apache-2.0 AND (GPL-3.0-only OR (MIT AND Apache-2.0))",
	"Apache-2.0 WITH LLVM-exception",
	"apache-2.0 WITH llvm-exception",
	"MIT OR Apache-2.0 WITH Classpath-exception-2.0",
])("accepts %s when the chosen terms are allowed", (expression) => {
	expect(checkLicence(expression)).toEqual([]);
});

test.each([
	"(MIT OR Apache-2.0) AND BUSL-1.1",
	"(MIT OR Apache-2.0) AND GPL-3.0-only",
	"MIT AND GPL-3.0-only",
	"GPL-3.0-only OR GPL-2.0-only",
	"busl-1.1",
	"BUSL-1.1+",
	"Apache-2.0 WITH Commons-Clause",
	"Apache-2.0 WITH Classpath-exception-2.0",
	"Apache-2.0 WITH GCC-exception-3.1",
	"MIT WITH LLVM-exception",
	"GPL-3.0-only WITH LLVM-exception",
	"Apache-2.0 WITH MIT",
	"Apache-2.0 WITH Made-Up-Exception",
	"MIT OR Apache-2.0 WITH Made-Up-Exception",
	"(Apache-2.0) WITH LLVM-exception",
	"UNKNOWN",
	"",
	"MIT OR Made-Up-Licence-1.0",
	"MIT OR (Apache-2.0",
	"MIT OR",
	"MIT or Apache-2.0",
	"MIT+OR Apache-2.0",
	"MIT+WITH LLVM-exception OR Apache-2.0",
	"MIT WITH",
	"MIT Apache-2.0",
])("rejects %j when the terms are unapproved or invalid", (expression) => {
	expect(checkLicence(expression)).toEqual([
		`example-package@1.0.0: licence ${expression} is not on the library list`,
	]);
});

test("uses the standalone list only for development dependencies", () => {
	expect(checkLicence("GPL-3.0-only", false)).toEqual([]);
});

test("a bare exception entry cannot approve a WITH combination", () => {
	expect(checkLicence("Apache-2.0 WITH LLVM-exception", false)).toEqual([
		"example-package@1.0.0: licence Apache-2.0 WITH LLVM-exception is not on the standalone list",
	]);
});

const sharedAcrossTiers: PackageRecord[] = [
	{ name: "shared", licence: "MIT", versions: ["5.1.1"] },
	{ name: "shared", licence: "GPL-3.0-only", versions: ["11.5.3"] },
];

test("holds a name to the tier of each version: a development-only version may use a standalone licence", () => {
	expect(
		findViolations(sharedAcrossTiers, new Set(["shared@5.1.1"]), lists),
	).toEqual([]);
});

test("fails a standalone-only licence once that version is also in production", () => {
	expect(
		findViolations(
			sharedAcrossTiers,
			new Set(["shared@5.1.1", "shared@11.5.3"]),
			lists,
		),
	).toEqual(["shared@11.5.3: licence GPL-3.0-only is not on the library list"]);
});

test("a denied licence fails a development-only version too", () => {
	expect(
		findViolations(
			[{ name: "tool", licence: "BUSL-1.1", versions: ["1.0.0"] }],
			new Set(),
			lists,
		),
	).toEqual(["tool@1.0.0: licence BUSL-1.1 is not on the standalone list"]);
});

test("the script reads the policy files and pnpm reports and fails on a violation", () => {
	const fixture = mkdtempSync(join(tmpdir(), "package-licences-"));
	try {
		writeFileSync(
			join(fixture, "pnpm"),
			`#!/bin/sh
case "$*" in
  "licenses list --json") printf '%s\\n' "$LICENCE_REPORT" ;;
  "licenses list --prod --json") printf '%s\\n' "$PROD_LICENCE_REPORT" ;;
  *) exit 2 ;;
esac
`,
			{ mode: 0o755 },
		);
		writeFileSync(
			join(fixture, "licences-allowed.txt"),
			`[library]
MIT
Apache-2.0
Apache-2.0   WITH  LLVM-exception  # an approved pair
BUSL-1.1
[standalone]
MIT
GPL-3.0-only
`,
		);
		writeFileSync(join(fixture, "licences-denied.txt"), "BUSL-1.1\n");
		writeFileSync(
			join(fixture, "packages-denied.txt"),
			"[npm]\nbanned-*\n[nuget]\nshared\n",
		);
		const all = {
			MIT: [{ name: "shared", versions: ["5.1.1"] }],
			"GPL-3.0-only": [{ name: "shared", versions: ["11.5.3"] }],
			"Apache-2.0 WITH LLVM-exception": [
				{ name: "linked", versions: ["2.0.0"] },
			],
			"BUSL-1.1": [{ name: "banned-tool", versions: ["1.0.0"] }],
		};
		const prod = {
			MIT: [{ name: "shared", versions: ["5.1.1"] }],
			"Apache-2.0 WITH LLVM-exception": [
				{ name: "linked", versions: ["2.0.0"] },
			],
		};

		const result = spawnSync("bash", ["scripts/check-packages.sh"], {
			encoding: "utf8",
			env: {
				...process.env,
				PATH: [fixture, process.env.PATH].join(delimiter),
				POLICY_DIR: fixture,
				LICENCE_REPORT: JSON.stringify(all),
				PROD_LICENCE_REPORT: JSON.stringify(prod),
			},
		});

		expect(result.status, result.stderr).toBe(1);
		expect(result.stderr).toBe(
			[
				"check-packages: violations among 4 resolved packages:",
				"  banned-tool@1.0.0: denied package name",
				"  banned-tool@1.0.0: licence BUSL-1.1 is not on the standalone list",
				"",
			].join("\n"),
		);
	} finally {
		rmSync(fixture, { recursive: true, force: true });
	}
});
