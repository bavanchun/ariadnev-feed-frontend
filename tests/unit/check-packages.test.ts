import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";

let fixture: string;

beforeAll(() => {
	fixture = mkdtempSync(join(tmpdir(), "package-licences-"));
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
Apache-2.0 WITH LLVM-exception
GPL-3.0-only WITH LLVM-exception
Apache-2.0 WITH Classpath-exception-2.0
BUSL-1.1
BUSL-1.1+
Apache-2.0 WITH Commons-Clause
[standalone]
MIT
Apache-2.0
GPL-3.0-only
LLVM-exception
`,
	);
	writeFileSync(
		join(fixture, "licences-denied.txt"),
		"BUSL-1.1\nClasspath-exception-2.0\nCommons-Clause\n",
	);
	writeFileSync(join(fixture, "packages-denied.txt"), "[npm]\n");
});

afterAll(() => {
	rmSync(fixture, { recursive: true, force: true });
});

function checkLicence(expression: string, production = true) {
	const report = JSON.stringify({
		[expression]: [{ name: "example-package", versions: ["1.0.0"] }],
	});
	return spawnSync("bash", ["scripts/check-packages.sh"], {
		encoding: "utf8",
		env: {
			...process.env,
			PATH: [fixture, process.env.PATH].join(delimiter),
			POLICY_DIR: fixture,
			LICENCE_REPORT: report,
			PROD_LICENCE_REPORT: production ? report : "{}",
		},
	});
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
	const result = checkLicence(expression);
	expect(result.status, result.stderr).toBe(0);
	expect(result.stdout).toContain("1 resolved packages pass");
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
	const result = checkLicence(expression);
	expect(result.status, result.stderr).toBe(1);
	expect(result.stderr).toContain(
		`example-package@1.0.0: licence ${expression} is not on the library list`,
	);
});

test("uses the standalone list only for development dependencies", () => {
	const result = checkLicence("GPL-3.0-only", false);
	expect(result.status, result.stderr).toBe(0);
});

test("a bare exception entry cannot approve a WITH combination", () => {
	const result = checkLicence("Apache-2.0 WITH LLVM-exception", false);
	expect(result.status, result.stderr).toBe(1);
	expect(result.stderr).toContain("is not on the standalone list");
});

function checkVersions(
	all: Record<string, { name: string; versions: string[] }[]>,
	prod: Record<string, { name: string; versions: string[] }[]>,
) {
	return spawnSync("bash", ["scripts/check-packages.sh"], {
		encoding: "utf8",
		env: {
			...process.env,
			PATH: [fixture, process.env.PATH].join(delimiter),
			POLICY_DIR: fixture,
			LICENCE_REPORT: JSON.stringify(all),
			PROD_LICENCE_REPORT: JSON.stringify(prod),
		},
	});
}

test("holds a name to the tier of each version: a development-only version may use a standalone licence", () => {
	const result = checkVersions(
		{
			MIT: [{ name: "shared", versions: ["5.1.1"] }],
			"GPL-3.0-only": [{ name: "shared", versions: ["11.5.3"] }],
		},
		{ MIT: [{ name: "shared", versions: ["5.1.1"] }] },
	);
	expect(result.status, result.stderr).toBe(0);
});

test("fails a standalone-only licence once that version is also in production", () => {
	const result = checkVersions(
		{
			MIT: [{ name: "shared", versions: ["5.1.1"] }],
			"GPL-3.0-only": [{ name: "shared", versions: ["11.5.3"] }],
		},
		{
			MIT: [{ name: "shared", versions: ["5.1.1"] }],
			"GPL-3.0-only": [{ name: "shared", versions: ["11.5.3"] }],
		},
	);
	expect(result.status, result.stderr).toBe(1);
	expect(result.stderr).toContain(
		"shared@11.5.3: licence GPL-3.0-only is not on the library list",
	);
});

test("a denied licence fails a development-only version too", () => {
	const result = checkVersions(
		{ "BUSL-1.1": [{ name: "tool", versions: ["1.0.0"] }] },
		{},
	);
	expect(result.status, result.stderr).toBe(1);
	expect(result.stderr).toContain(
		"tool@1.0.0: licence BUSL-1.1 is not on the standalone list",
	);
});
