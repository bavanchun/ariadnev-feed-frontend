import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FeatureScreenCore } from "#/app/feature-screen-core";
import {
	type FeatureSource,
	findFeatureSource,
	registerFeatureSource,
} from "#/app/feature-sources";
import { OverlayProvider } from "#/components/ui/overlays/overlay-provider";
import type { AdminScreenId } from "#/features/admin/admin-screens";
import { adminScreens } from "#/features/admin/admin-screens";
import { renderAdminView } from "#/features/admin/admin-view";
import { apiFixture } from "#/features/admin/kit-screens/fixtures/api-fixture";
import { auditFixture } from "#/features/admin/kit-screens/fixtures/audit-fixture";
import { digestsFixture } from "#/features/admin/kit-screens/fixtures/digests-fixture";
import { ingestionFixture } from "#/features/admin/kit-screens/fixtures/ingestion-fixture";
import { moderationFixture } from "#/features/admin/kit-screens/fixtures/moderation-fixture";
import { overviewFixture } from "#/features/admin/kit-screens/fixtures/overview-fixture";
import { sourcesFixture } from "#/features/admin/kit-screens/fixtures/sources-fixture";
import { usersFixture } from "#/features/admin/kit-screens/fixtures/users-fixture";

// The router's link needs a router to render in; here a plain anchor stands in for it.
vi.mock("#/app/app-link", () => ({
	AppLink: ({
		href,
		children,
		...props
	}: {
		href: string;
		children?: unknown;
	}) => createElement("a", { href, ...props }, children as never),
}));

// One view per screen, as a source of the `admin` feature would return it, and a phrase that only
// that screen's populated markup carries.
const views = {
	overview: [overviewFixture(), "adm-overview"],
	sources: [sourcesFixture(), "adm-src-name"],
	moderation: [moderationFixture(), "adm-q__item"],
	digests: [digestsFixture(), "adm-stories"],
	users: [usersFixture(), "adm-usercell"],
	ingestion: [ingestionFixture(), "adm-pipeline"],
	api: [apiFixture(), "adm-api-charts"],
	audit: [auditFixture(), "adm-audit-filters"],
} as const satisfies Record<AdminScreenId, readonly [unknown, string]>;

const unavailableMark = "empty";

function show(
	screen: AdminScreenId,
	source: FeatureSource<"admin"> | undefined,
) {
	const client = new QueryClient();
	const view = views[screen][0];
	client.setQueryData(["feature-screen", "admin", { screen }], view);
	const core = createElement(FeatureScreenCore<"admin">, {
		feature: "admin",
		state: "available",
		source,
		params: { screen },
		unavailable: createElement(
			"p",
			{ className: unavailableMark },
			"UNAVAILABLE",
		),
		render: (value) => renderAdminView(screen, value),
		fallback: createElement("p", null, "LOADING"),
		renderError: () => createElement("p", null, "ERROR"),
	});
	return renderToString(
		createElement(
			QueryClientProvider,
			{ client },
			createElement(OverlayProvider, null, core),
		),
	);
}

let forget: (() => void) | undefined;
afterEach(() => forget?.());

describe("the admin routes", () => {
	for (const screen of adminScreens) {
		it(`the ${screen} route renders its populated screen once a source is registered`, () => {
			expect(findFeatureSource("admin")).toBeUndefined();
			expect(show(screen, undefined)).toContain("UNAVAILABLE");
			const source: FeatureSource<"admin"> = {
				feature: "admin",
				load: async () => views[screen][0],
			};
			forget = registerFeatureSource(source);
			const html = show(screen, findFeatureSource("admin"));
			expect(html).toContain(views[screen][1]);
			expect(html).not.toContain("UNAVAILABLE");
		});
	}

	it("shows the unavailable frame when a source returns another screen's view", () => {
		const html = renderToString(
			createElement("div", null, renderAdminView("sources", views.audit[0])),
		);
		expect(html).not.toContain("adm-audit-filters");
		expect(html).toContain("adm-toolbar");
	});
});
