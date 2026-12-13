import { createFileRoute, notFound } from "@tanstack/react-router";
import { type ComponentType, lazy, Suspense } from "react";
import {
	KitScreenFrame,
	KitScreenReady,
} from "#/app/kit-screens/kit-screen-frame";
import { kitScreens } from "#/app/kit-screens/registry";
import { titled } from "#/app/page-title";
import type { LayoutName } from "#/app/route-manifest";

// The screen component is loaded by the component itself: loader data is sent to the browser,
// and a component cannot be. The loader answers what the page needs to frame and title it.
const screens = new Map<string, ComponentType>();

function screenFor(id: string): ComponentType {
	let found = screens.get(id);
	if (!found) {
		found = lazy(async () => {
			const entry = await kitScreens.get(id);
			if (!entry) throw new Error(`Unknown kit screen: ${id}`);
			return { default: entry.Screen };
		});
		screens.set(id, found);
	}
	return found;
}

export const Route = createFileRoute("/kit_/screens/$screenId")({
	loader: async ({ params }) => {
		const entry = await kitScreens.get(params.screenId);
		if (!entry) throw notFound();
		return {
			id: entry.id,
			layout: entry.layout as LayoutName,
			title: entry.titleKey(),
		};
	},
	head: ({ loaderData }) => ({
		meta: [
			...(loaderData ? [{ title: titled(loaderData.title) }] : []),
			{ name: "robots", content: "noindex" },
		],
	}),
	component: KitScreenPage,
});

function KitScreenPage() {
	const { id, layout } = Route.useLoaderData();
	const Screen = screenFor(id);
	return (
		<KitScreenFrame layout={layout}>
			<Suspense fallback={null}>
				<Screen />
				<KitScreenReady />
			</Suspense>
		</KitScreenFrame>
	);
}
