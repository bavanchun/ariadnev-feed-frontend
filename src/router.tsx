import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { NotFoundScreen } from "#/app/system-screens/not-found-screen";
import { PendingScreen } from "#/app/system-screens/pending-screen";
import { RouteError } from "#/app/system-screens/route-error";
import { routeViewTransition } from "#/app/transitions/view-transition";
import { pinRenderedLocale } from "#/lib/locale/rendered-locale";
import { rootQueryOptions } from "#/lib/query/availability";
import { createQueryClient } from "#/lib/query/query-client";
import { csrfQueryOptions, sessionQueryOptions } from "#/lib/query/session";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
	// In the browser, before anything renders: the language is the one the server rendered.
	pinRenderedLocale();
	// A new client for every request on the server, so one visitor's data never reaches another.
	const queryClient = createQueryClient();
	const router = createRouter({
		routeTree,
		context: { queryClient },
		scrollRestoration: true,
		defaultPreload: "intent",
		defaultPreloadStaleTime: 0,
		// A client navigation to another path runs a view transition; the option function says
		// when not to (first load, reduced motion, no API).
		defaultViewTransition: routeViewTransition,
		// A route that is still loading after 300 ms shows its skeleton; faster loads never flash it.
		defaultPendingMs: 300,
		defaultPendingMinMs: 0,
		defaultPendingComponent: PendingScreen,
		defaultNotFoundComponent: () => <NotFoundScreen />,
		defaultErrorComponent: RouteError,
	});

	setupRouterSsrQueryIntegration({ router, queryClient });

	// Start the two reads every screen needs while the page renders; the results stream to the
	// browser with the page, so a screen that asks for them finds them already in its cache.
	if (typeof document === "undefined") {
		void queryClient.prefetchQuery(rootQueryOptions);
		void queryClient.prefetchQuery(sessionQueryOptions);
		void queryClient.prefetchQuery(csrfQueryOptions);
	}
	return router;
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof getRouter>;
	}
}
