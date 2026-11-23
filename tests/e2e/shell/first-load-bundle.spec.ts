import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

// The first load of a page carries the code that page needs, not the bento's, the charts' or the
// palette's. Route code is split per route, so these chunks arrive when a route asks for them.
const clientAssets = join(process.cwd(), "dist/client/assets");

function chunksContaining(marker: string): string[] {
	return readdirSync(clientAssets)
		.filter((name) => name.endsWith(".js"))
		.filter((name) =>
			readFileSync(join(clientAssets, name), "utf8").includes(marker),
		)
		.map((name) => `/assets/${name}`);
}

test("the first load of / does not include the chart or drag-and-drop code", async ({
	page,
}) => {
	const loaded = new Set<string>();
	page.on("response", (response) => {
		const url = new URL(response.url());
		if (url.pathname.endsWith(".js")) loaded.add(url.pathname);
	});
	await page.goto("/");
	await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
	await page.waitForLoadState("networkidle");

	// Chart code is recognised by a class name only it draws; d3 arrives with it.
	const chartChunks = chunksContaining("chart__plot");
	expect(chartChunks.length).toBeGreaterThan(0);
	for (const chunk of chartChunks) expect(loaded, chunk).not.toContain(chunk);
	// Nothing of the drag-and-drop library or the palette is in the first load either.
	for (const marker of ["dnd-kit", "palette-dialog"]) {
		for (const chunk of chunksContaining(marker))
			expect(loaded, chunk).not.toContain(chunk);
	}

	const bytes = [...loaded].reduce(
		(sum, path) =>
			sum +
			readFileSync(join(clientAssets, path.replace("/assets/", ""))).length,
		0,
	);
	test.info().annotations.push({
		type: "first-load-js-bytes",
		description: String(bytes),
	});
	console.log(
		`first-load JS of /: ${loaded.size} files, ${bytes} bytes (before compression)`,
	);
});
