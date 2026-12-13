import { mkdirSync, writeFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import { type ToleranceTarget, tolerances } from "../visual/tolerances";
import { expectSameGeometry, type GeometryPair } from "./geometry";
import { waitForHydration } from "./hydration";
import { countMaskedPixels, mismatchRatio } from "./mismatch-ratio";
import {
	type Locale,
	openPrototype,
	type PrototypeOptions,
	type Theme,
} from "./prototype";

export const viewports = {
	desktop: { width: 1440, height: 900 },
	tablet: { width: 834, height: 1112 },
	phone: { width: 390, height: 844 },
} as const;
export type ViewportName = keyof typeof viewports;

export type Rect = { x: number; y: number; width: number; height: number };

/** The same region found by a different selector on each side. */
export type SideSelectors = { product: string; prototype: string };

type Side = "product" | "prototype";

/** The selector of a region on one side, or the rectangle itself. */
function regionOn(
	region: string | Rect | SideSelectors,
	side: Side,
): string | Rect {
	if (typeof region === "string") return region;
	if ("product" in region) return region[side];
	return region;
}

/** A part of the page that holds data on one side only, painted flat on both. */
export type Mask = {
	/** Why this region is excluded; shown in the report. */
	reason: string;
	/**
	 * Remove the elements from both pages instead of painting them flat: for text that differs
	 * between the sides, where a painted box would differ in size and move what follows it. The
	 * layout around them is still compared.
	 */
	hide?: boolean;
	product: string[];
	prototype: string[];
};

export type CompareOptions = {
	/** The product page; a second page is opened for the prototype in the same context. */
	page: Page;
	productPath: string;
	prototypeHash: string;
	/**
	 * A selector present on both sides, a selector for each side (when the two pages mark the
	 * region differently), or a rectangle in page coordinates.
	 */
	region: string | Rect | SideSelectors;
	/** What must be visible before the screenshot when the region is a rectangle. */
	ready?: string;
	/** Content that appears after the page is ready, such as tables read from live tokens. */
	settle?: string;
	viewport: ViewportName;
	theme: Theme;
	locale: Locale;
	target: ToleranceTarget;
	masks?: Mask[];
	/** Icon boxes are masked on both sides by default; the icon grid turns this off. */
	maskIcons?: boolean;
	pairs?: GeometryPair[];
	session?: PrototypeOptions["session"];
	/**
	 * Capture only what is in the viewport, not the whole page: for fixed and sticky parts of the
	 * shell, whose size and place depend on the viewport and would change in a full-page capture.
	 */
	viewportOnly?: boolean;
	/** Keep the prototype's own chrome visible, for comparing the shell. */
	showChrome?: boolean;
	/** Stop the prototype's clock and simulated live updates; for screens that show times. */
	freeze?: boolean;
	/** Steps run on each page once both are ready and before the screenshot, such as opening a layer. */
	prepare?: {
		product?: (page: Page) => Promise<void>;
		prototype?: (page: Page) => Promise<void>;
	};
};

export type CompareResult = {
	ratio: number;
	badCells: { x: number; y: number; ratio: number }[];
};

const productOrigin = `http://localhost:${process.env.E2E_PORT ?? 4173}`;
const imageFolder = "test-results/fidelity";
const maskColour = "#ff00ff";
const cell = 32;
const cellLimit = 0.25;

const iconSelector = { product: "[data-icon]", prototype: "svg.icon" } as const;

/** Icons outside the compared region (the prototype's hidden tab bar) are not masked. */
function inRegion(region: string | Rect, selector: string): string {
	return typeof region === "string" ? `${region} ${selector}` : selector;
}

/**
 * Opens a product page the way a comparison sees it: the theme and locale cookies, the viewport,
 * the shell hidden (unless kept), hydrated and with its fonts ready.
 */
export async function prepareProduct(
	page: Page,
	options: Pick<
		CompareOptions,
		"productPath" | "viewport" | "theme" | "locale" | "showChrome"
	>,
	readySelector: string,
) {
	await page.context().addCookies([
		{ name: "av-theme", value: options.theme, url: productOrigin },
		{
			name: "PARAGLIDE_LOCALE",
			value: options.locale,
			url: productOrigin,
		},
	]);
	await page.setViewportSize(viewports[options.viewport]);
	await page.goto(options.productPath);
	// The prototype side hides its top bar, sidebar and tab bar (they keep their space), so the
	// product's are hidden the same way; a fixed tab bar would otherwise be drawn mid-page in a
	// full-page capture. The shell comparisons keep both.
	if (!options.showChrome) {
		await page.addStyleTag({
			content: ".topbar, .sidebar, .tabbar { visibility: hidden !important; }",
		});
	}
	await page.locator(readySelector).first().waitFor({ state: "visible" });
	// A click before React attaches is lost, and under load the page hydrates late.
	await waitForHydration(page);
	await page.evaluate(() => document.fonts.ready);
}

async function regionRect(page: Page, region: string | Rect): Promise<Rect> {
	await page.evaluate(() => window.scrollTo(0, 0));
	if (typeof region !== "string") return region;
	const target = page.locator(region).first();
	// The two pages reach the region through different content above it, so it can start on a
	// fraction of a pixel on one side and on a whole pixel on the other, and the same text then
	// rasterises differently. The page is moved up by that fraction so the region starts on a
	// pixel boundary on both sides.
	const top = (await target.boundingBox())?.y ?? 0;
	const fraction = top - Math.floor(top);
	if (fraction > 0) {
		await page.evaluate((shift) => {
			document.body.style.marginTop = `${-shift}px`;
		}, fraction);
	}
	const box = await target.boundingBox();
	if (!box) throw new Error(`The region ${region} has no box`);
	return {
		x: Math.round(box.x),
		y: Math.round(box.y),
		width: Math.round(box.width),
		height: Math.round(box.height),
	};
}

async function shoot(
	page: Page,
	clip: Rect,
	maskSelectors: string[],
	fullPage: boolean,
): Promise<Buffer> {
	return page.screenshot({
		fullPage,
		clip,
		animations: "disabled",
		caret: "hide",
		mask: maskSelectors.map((selector) => page.locator(selector)),
		maskColor: maskColour,
	});
}

/**
 * Screenshots the same region of the prototype and of the product in one run, under the same
 * viewport, theme and locale, and fails on any of three things: the overall mismatch ratio is
 * over the target's tolerance; a 32 px cell of the region is more than a quarter mismatched
 * (a wrong small control that barely moves the ratio); or a listed element pair differs in box,
 * type, colour, radius, padding or gap. The prototype, product and diff images are attached to
 * the test report.
 */
export async function compareWithPrototype(
	options: CompareOptions,
): Promise<CompareResult> {
	const { page, region, target } = options;
	const tolerance = tolerances[target];
	const readyOn = (side: Side) => {
		const on = regionOn(region, side);
		return typeof on === "string" ? on : (options.ready ?? "h1");
	};
	const prototypePage = await page.context().newPage();
	await prototypePage.setViewportSize(viewports[options.viewport]);

	try {
		const [opened] = await Promise.all([
			openPrototype(prototypePage, {
				hash: options.prototypeHash,
				theme: options.theme,
				locale: options.locale,
				session: options.session,
				ready: readyOn("prototype"),
				showChrome: options.showChrome,
				freeze: options.freeze,
			}),
			prepareProduct(page, options, readyOn("product")),
		]);
		if (options.settle) {
			const settle = options.settle;
			await Promise.all([
				page.locator(settle).first().waitFor({ state: "visible" }),
				prototypePage.locator(settle).first().waitFor({ state: "visible" }),
			]);
		}
		// The font shim must have served both pages' fonts, or every glyph would differ.
		expect(
			opened.fontRequests(),
			"prototype font requests answered",
		).toBeGreaterThan(0);

		await Promise.all([
			options.prepare?.product?.(page),
			options.prepare?.prototype?.(prototypePage),
		]);

		const maskIcons = options.maskIcons ?? true;
		const painted = (options.masks ?? []).filter((mask) => !mask.hide);
		const hidden = (options.masks ?? []).filter((mask) => mask.hide);
		for (const [target, side] of [
			[page, "product"],
			[prototypePage, "prototype"],
		] as const) {
			const selectors = hidden.flatMap((mask) => mask[side]);
			if (selectors.length) {
				await target.addStyleTag({
					content: `${selectors.join(", ")} { display: none !important; }`,
				});
			}
		}
		const productMasks = [
			...(maskIcons
				? [inRegion(regionOn(region, "product"), iconSelector.product)]
				: []),
			...painted.flatMap((mask) => mask.product),
		];
		const prototypeMasks = [
			...(maskIcons
				? [inRegion(regionOn(region, "prototype"), iconSelector.prototype)]
				: []),
			...painted.flatMap((mask) => mask.prototype),
		];

		const [productRect, prototypeRect] = await Promise.all([
			regionRect(page, regionOn(region, "product")),
			regionRect(prototypePage, regionOn(region, "prototype")),
		]);
		const [productPng, prototypePng] = await Promise.all([
			shoot(page, productRect, productMasks, !options.viewportOnly),
			shoot(
				prototypePage,
				prototypeRect,
				prototypeMasks,
				!options.viewportOnly,
			),
		]);

		const label = `${target}-${options.theme}-${options.viewport}-${options.locale}`;
		const info = test.info();
		await info.attach(`${label}-prototype.png`, {
			body: prototypePng,
			contentType: "image/png",
		});
		await info.attach(`${label}-product.png`, {
			body: productPng,
			contentType: "image/png",
		});

		const expected = PNG.sync.read(prototypePng);
		const actual = PNG.sync.read(productPng);
		expect(
			{ width: actual.width, height: actual.height },
			`product region size, prototype is ${expected.width}x${expected.height}`,
		).toEqual({ width: expected.width, height: expected.height });

		const { width, height } = expected;
		const diff = new PNG({ width, height });
		const mismatched = pixelmatch(
			expected.data,
			actual.data,
			diff.data,
			width,
			height,
			{
				threshold: 0.1,
				includeAA: false,
				diffColor: [255, 0, 255],
				aaColor: [255, 255, 0],
			},
		);
		const diffPng = PNG.sync.write(diff);
		await info.attach(`${label}-diff.png`, {
			body: diffPng,
			contentType: "image/png",
		});
		// The same three images next to each other on disk, for a first look without the report.
		mkdirSync(imageFolder, { recursive: true });
		for (const [kind, body] of [
			["prototype", prototypePng],
			["product", productPng],
			["diff", diffPng],
		] as const) {
			writeFileSync(`${imageFolder}/${label}-${kind}.png`, body);
		}

		// Masked regions are painted the same on both sides; they count as neither match nor
		// mismatch, so the ratio is taken over the pixels that were really compared.
		const ratio = mismatchRatio(
			mismatched,
			width * height,
			countMaskedPixels(expected.data),
		);
		const badCells = findBadCells(diff, width, height);
		const result = { ratio, badCells };

		// Geometry runs in the same test, so one failure shows every kind of difference.
		const problems: string[] = [];
		if (ratio > tolerance.maxRatio) {
			problems.push(
				`mismatch ratio ${(ratio * 100).toFixed(3)}% is over ${(tolerance.maxRatio * 100).toFixed(2)}% (${tolerance.reason})`,
			);
		}
		if (badCells.length > 0) {
			problems.push(
				`${badCells.length} cells of ${cell}px are over ${cellLimit * 100}% mismatched, first: ${badCells
					.slice(0, 8)
					.map((c) => `(${c.x},${c.y}) ${(c.ratio * 100).toFixed(0)}%`)
					.join(" ")}`,
			);
		}
		if (options.pairs?.length) {
			try {
				await expectSameGeometry({
					prototypePage,
					productPage: page,
					prototypeRegion: stringOrNull(regionOn(region, "prototype")),
					productRegion: stringOrNull(regionOn(region, "product")),
					pairs: options.pairs,
				});
			} catch (error) {
				problems.push(`geometry:\n${(error as Error).message}`);
			}
		}
		expect(problems, problems.join("\n")).toEqual([]);
		return result;
	} finally {
		await prototypePage.close();
	}
}

function stringOrNull(region: string | Rect): string | null {
	return typeof region === "string" ? region : null;
}

/** Cells of the diff image where more than a quarter of the pixels are mismatched. */
function findBadCells(diff: PNG, width: number, height: number) {
	const bad: { x: number; y: number; ratio: number }[] = [];
	for (let top = 0; top < height; top += cell) {
		for (let left = 0; left < width; left += cell) {
			const cellWidth = Math.min(cell, width - left);
			const cellHeight = Math.min(cell, height - top);
			let count = 0;
			for (let y = top; y < top + cellHeight; y++) {
				for (let x = left; x < left + cellWidth; x++) {
					const at = (y * width + x) * 4;
					if (
						diff.data[at] === 255 &&
						diff.data[at + 1] === 0 &&
						diff.data[at + 2] === 255
					) {
						count++;
					}
				}
			}
			const ratio = count / (cellWidth * cellHeight);
			if (ratio > cellLimit) bad.push({ x: left, y: top, ratio });
		}
	}
	return bad;
}
