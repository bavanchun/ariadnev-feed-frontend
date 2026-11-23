import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { rootQueryOptions } from "#/lib/query/availability";
import { createQueryClient } from "#/lib/query/query-client";
import { sessionQueryOptions } from "#/lib/query/session";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
	// A new client for every request on the server, so one visitor's data never reaches another.
	const queryClient = createQueryClient();
	const router = createRouter({
		routeTree,
		context: { queryClient },
		scrollRestoration: true,
		defaultPreload: "intent",
		defaultPreloadStaleTime: 0,
	});

	setupRouterSsrQueryIntegration({ router, queryClient });

	// Start the two reads every screen needs while the page renders; the results stream to the
	// browser with the page, so a screen that asks for them finds them already in its cache.
	if (typeof document === "undefined") {
		void queryClient.prefetchQuery(rootQueryOptions);
		void queryClient.prefetchQuery(sessionQueryOptions);
	}
	return router;
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof getRouter>;
	}
}
