import { test } from "@playwright/test";
import { compareWithPrototype, type ViewportName } from "../support/compare";
import type { GeometryPair } from "../support/geometry";

// The live core routes show the designed unavailable state in place of their data, so only what
// the design draws the same way is compared: each page's heading block, against the same
// prototype screen, in both themes on a desktop and a phone.

type Route = {
	id: string;
	path: string;
	prototypeHash: string;
	/** The heading block on the product and on the prototype. */
	region: { product: string; prototype: string };
	pairs: GeometryPair[];
	/** What the prototype draws for something the product has no stream for. */
	hide?: { prototype: string[] };
};

const header = (name: string, selector: string): GeometryPair => ({
	name,
	prototype: selector,
	product: selector,
});

const pageHeader = [
	header("page header", ".page-header"),
	header("title", ".page-header h1"),
	header("lead", ".page-header .t-lead"),
];

const routes: Route[] = [
	{
		id: "feed",
		path: "/feed",
		prototypeHash: "feed",
		region: {
			product: "main .page-header",
			prototype: "#av-main .page-header",
		},
		pairs: pageHeader,
		// The indicator beside the title draws only for a stream the screen is subscribed to.
		hide: { prototype: [".page-header__actions"] },
	},
	{
		id: "search",
		path: "/search?q=uv",
		prototypeHash: "search?q=uv",
		region: {
			product: "main .page-header",
			prototype: "#av-main .page-header",
		},
		pairs: pageHeader,
	},
	{
		id: "compare",
		path: "/compare",
		prototypeHash: "compare",
		region: {
			product: "main .page-header",
			prototype: "#av-main .page-header",
		},
		pairs: pageHeader,
	},
];

const viewports: ViewportName[] = ["desktop", "phone"];

for (const route of routes) {
	for (const viewport of viewports) {
		for (const theme of ["dark", "light"] as const) {
			test(`the ${route.id} heading matches the prototype in ${theme} at ${viewport}`, async ({
				page,
			}) => {
				await compareWithPrototype({
					page,
					productPath: route.path,
					prototypeHash: route.prototypeHash,
					region: route.region,
					viewport,
					theme,
					locale: "vi",
					target: "core-headers",
					pairs: route.pairs,
					freeze: true,
					masks: route.hide
						? [
								{
									reason:
										"the live indicator renders only for a real stream, and the product has none here",
									hide: true,
									product: [],
									prototype: route.hide.prototype,
								},
							]
						: undefined,
				});
			});
		}
	}
}
