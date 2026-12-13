import { spawnSync } from "node:child_process";
import { expect, test } from "vitest";

function decide(changed: string[]) {
	const result = spawnSync("node", ["scripts/kit-comparison-inputs.mjs"], {
		input: changed.join("\n"),
		encoding: "utf8",
	});
	expect(result.status).toBe(0);
	return result.stdout.trim();
}

test.each<[string, string[]]>([
	["docs only", ["docs/architecture/ci-runners.md", "CHANGELOG.md"]],
	["a feature /kit does not import", ["src/features/account/missing.tsx"]],
	["messages of an area /kit does not use", ["src/i18n/messages/x/vi.json"]],
	["a unit test", ["tests/unit/check-packages.test.ts"]],
])("skips the comparisons for %s", (_name, changed) => {
	expect(decide(changed)).toBe("skip");
});

test.each<[string, string[]]>([
	["no changed file", []],
	["the kit route", ["src/routes/_app/kit.tsx"]],
	["a design token", ["src/styles/tokens.css"]],
	["a shared component", ["src/components/anything.tsx"]],
	["the kit messages", ["src/i18n/messages/kit/vi.json"]],
	["the workflows", [".github/workflows/ci.yml"]],
	["the lockfile", ["pnpm-lock.yaml"]],
	["a screen a kit section imports", ["src/features/home/home-board.tsx"]],
	["an area's palette commands", ["src/features/account/commands.ts"]],
	[
		"the messages of a screen a kit section imports",
		["src/i18n/messages/home/vi.json"],
	],
	["a kit spec in any folder", ["tests/e2e/components/kit-a.visual.spec.ts"]],
	["an unknown root file", ["something-new.txt"]],
	["a docs change beside a token change", ["README.md", "src/styles/x.css"]],
])("runs the comparisons for %s", (_name, changed) => {
	expect(decide(changed)).toBe("run");
});
