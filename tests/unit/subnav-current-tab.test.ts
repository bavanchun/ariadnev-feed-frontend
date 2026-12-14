import {
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import { type ComponentType, createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AdminSubnav } from "#/app/shell/admin-subnav";
import { AccountSubnav } from "#/features/account/account-page";

/** Renders a strip at `path` and returns the links marked as the current page. */
async function currentLinks(
	Strip: ComponentType,
	path: string,
): Promise<string[]> {
	const router = createRouter({
		routeTree: createRootRoute({ component: () => createElement(Strip) }),
		history: createMemoryHistory({ initialEntries: [path] }),
	});
	await router.load();
	const html = renderToString(createElement(RouterProvider, { router }));
	return [...html.matchAll(/<a\b[^>]*>/g)]
		.map(([tag]) => tag)
		.filter((tag) => tag.includes('aria-current="page"'))
		.map((tag) => /href="([^"]*)"/.exec(tag)?.[1] ?? "");
}

describe("a section strip on a nested route", () => {
	it("marks only the account tab of the current screen, not the parent's", async () => {
		expect(await currentLinks(AccountSubnav, "/account/ai")).toEqual([
			"/account/ai",
		]);
	});

	it("marks only the admin tab of the current screen, not the overview", async () => {
		expect(await currentLinks(AdminSubnav, "/admin/sources")).toEqual([
			"/admin/sources",
		]);
	});
});
