import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** WCAG 2.2 A and AA, and no rule is switched off. */
const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

export async function expectNoAxeViolations(
	page: Page,
	options?: { include?: string },
): Promise<void> {
	let builder = new AxeBuilder({ page }).withTags(tags);
	if (options?.include) builder = builder.include(options.include);
	const { violations } = await builder.analyze();
	const report = violations.map(
		(violation) =>
			`${violation.id} (${violation.impact}): ${violation.help}\n${violation.nodes
				.map((node) => `  ${node.target.join(" ")}\n    ${node.failureSummary}`)
				.join("\n")}`,
	);
	expect(report, report.join("\n\n")).toEqual([]);
}
