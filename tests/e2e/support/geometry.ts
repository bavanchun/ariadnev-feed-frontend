import { expect, type Page } from "@playwright/test";

/** One element on each side that must look the same: prototype selector, product selector. */
export type GeometryPair = {
	/** A name for the report. */
	name: string;
	prototype: string;
	product: string;
	/**
	 * The parts of the box to compare, relative to the region; all four when left out. A pair
	 * whose size follows its content (a header holding a person's data) names only the edges
	 * the layout fixes.
	 */
	box?: readonly BoxKey[];
	/**
	 * The design leaves this element out here: neither side may have it. A pair that measures
	 * still needs a match in the prototype, so a mistyped selector never passes by matching
	 * nothing on both sides.
	 */
	absent?: true;
};

type BoxKey = "x" | "y" | "width" | "height";
const allBoxKeys: readonly BoxKey[] = ["x", "y", "width", "height"];

const styleProperties = [
	"fontFamily",
	"fontSize",
	"fontWeight",
	"lineHeight",
	"letterSpacing",
	"color",
	"backgroundColor",
	"borderTopLeftRadius",
	"borderTopRightRadius",
	"borderBottomRightRadius",
	"borderBottomLeftRadius",
	"paddingTop",
	"paddingRight",
	"paddingBottom",
	"paddingLeft",
	"rowGap",
	"columnGap",
] as const;

type Measured = {
	box: { x: number; y: number; width: number; height: number };
	style: Record<string, string>;
};

/** Every element matching `selector`, with its box relative to `regionSelector` and its styles. */
async function measure(
	page: Page,
	regionSelector: string | null,
	selector: string,
): Promise<Measured[]> {
	return page.evaluate(
		({ regionSelector, selector, styleProperties }) => {
			const region = regionSelector
				? document.querySelector(regionSelector)
				: document.documentElement;
			const origin = region?.getBoundingClientRect();
			return [...document.querySelectorAll(selector)].map((element) => {
				const rect = element.getBoundingClientRect();
				const computed = getComputedStyle(element) as unknown as Record<
					string,
					string
				>;
				return {
					box: {
						x: rect.x - (origin?.x ?? 0),
						y: rect.y - (origin?.y ?? 0),
						width: rect.width,
						height: rect.height,
					},
					style: Object.fromEntries(
						styleProperties.map((property) => [
							property,
							computed[property] ?? "",
						]),
					),
				};
			});
		},
		{ regionSelector, selector, styleProperties: [...styleProperties] },
	);
}

/**
 * Asserts that each pair of elements has the same box (within 1 px, relative to the compared
 * region) and the same computed type, colour, radius, padding and gap. Every difference is
 * listed with both values, so a failing run says what to change.
 */
export async function expectSameGeometry({
	prototypePage,
	productPage,
	prototypeRegion,
	productRegion,
	pairs,
}: {
	prototypePage: Page;
	productPage: Page;
	/** The region the boxes are measured from, or null for the page origin. */
	prototypeRegion: string | null;
	productRegion: string | null;
	pairs: GeometryPair[];
}): Promise<void> {
	const problems: string[] = [];
	for (const pair of pairs) {
		const [expected, actual] = await Promise.all([
			measure(prototypePage, prototypeRegion, pair.prototype),
			measure(productPage, productRegion, pair.product),
		]);
		if (pair.absent) {
			for (const [side, found] of [
				["prototype", expected],
				["product", actual],
			] as const) {
				if (found.length > 0) {
					problems.push(
						`${pair.name}: the design has none here, but the ${side} has ${found.length}`,
					);
				}
			}
			continue;
		}
		if (expected.length === 0) {
			problems.push(
				`${pair.name}: no element matches ${pair.prototype} in the prototype`,
			);
			continue;
		}
		if (expected.length !== actual.length) {
			problems.push(
				`${pair.name}: the prototype has ${expected.length} elements, the product ${actual.length}`,
			);
			continue;
		}
		expected.forEach((want, index) => {
			const got = actual[index] as Measured;
			const label = `${pair.name}[${index}]`;
			for (const key of pair.box ?? allBoxKeys) {
				if (Math.abs(want.box[key] - got.box[key]) > 1) {
					problems.push(
						`${label} ${key}: prototype ${want.box[key].toFixed(2)}, product ${got.box[key].toFixed(2)}`,
					);
				}
			}
			for (const property of styleProperties) {
				if (want.style[property] !== got.style[property]) {
					problems.push(
						`${label} ${property}: prototype "${want.style[property]}", product "${got.style[property]}"`,
					);
				}
			}
		});
	}
	expect(problems, problems.join("\n")).toEqual([]);
}
