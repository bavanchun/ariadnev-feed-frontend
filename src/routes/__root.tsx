import latinFont from "@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2?url";
import vietnameseFont from "@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-vietnamese-wght-normal.woff2?url";
import type { QueryClient } from "@tanstack/react-query";
import {
	createRootRouteWithContext,
	HeadContent,
	Outlet,
	Scripts,
} from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import type { ReactNode } from "react";
import { documentTitle } from "#/app/page-title";
import { AppProviders } from "#/app/providers";
import { parseRail, RAIL_COOKIE } from "#/app/shell/rail";
import { NotFoundScreen } from "#/app/system-screens/not-found-screen";
import { RouteError } from "#/app/system-screens/route-error";
import { m } from "#/i18n/paraglide/messages.js";
import { getLocale } from "#/i18n/paraglide/runtime.js";
import {
	MOTION_COOKIE,
	type MotionPreference,
	MotionProvider,
	parseMotionPreference,
} from "#/lib/motion";
import { sessionQueryOptions } from "#/lib/query/session";
import { parseTheme, THEME_COOKIE, type Theme } from "#/lib/theme";
import { pwaHead } from "#/pwa/head";
import appCss from "#/styles/app.css?url";

type RenderPreferences = {
	theme: Theme;
	motion: MotionPreference;
	/** Whether the sidebar is collapsed to the rail. */
	rail: boolean;
};

export type RouterContext = { queryClient: QueryClient };

// Read on the server from the request cookies, so the first byte of HTML already carries the
// visitor's theme and motion setting and the page never flashes the wrong theme.
const getRenderPreferences = createServerFn({ method: "GET" }).handler(
	(): RenderPreferences => ({
		theme: parseTheme(getCookie(THEME_COOKIE)),
		motion: parseMotionPreference(getCookie(MOTION_COOKIE)),
		rail: parseRail(getCookie(RAIL_COOKIE)),
	}),
);

// In the browser the attributes on <html> are the source of truth: setTheme and the motion
// setting change them directly, so a navigation never resets them from a stale value.
function readRenderPreferences(): RenderPreferences {
	const { theme, motion, rail } = document.documentElement.dataset;
	return {
		theme: parseTheme(theme),
		motion: parseMotionPreference(motion),
		rail: rail === "collapsed",
	};
}

const fontPreload = (href: string) => ({
	rel: "preload",
	as: "font",
	type: "font/woff2",
	href,
	crossOrigin: "anonymous" as const,
});

export const Route = createRootRouteWithContext<RouterContext>()({
	beforeLoad: async ({ context }) => {
		const preferences =
			typeof document === "undefined"
				? await getRenderPreferences()
				: readRenderPreferences();
		// Resolved once here and handed down through the router context, so a guard never
		// flashes a member page and then redirects.
		const session =
			await context.queryClient.ensureQueryData(sessionQueryOptions);
		return { ...preferences, session };
	},
	head: ({ matches }) => {
		const leaf = matches.at(-1);
		// The match that failed, if any: its status decides between the page and a system screen.
		const failed = matches.find(
			(match) => match.status === "notFound" || match.status === "error",
		);
		return {
			meta: [
				{ charSet: "utf-8" },
				{ name: "viewport", content: "width=device-width, initial-scale=1" },
				{
					title: leaf
						? documentTitle({
								pathname: leaf.pathname,
								status: failed?.status ?? leaf.status,
								error: failed?.error,
								unmatched: matches.length === 1,
							})
						: m.common_app_name(),
				},
			],
			links: [
				// The subsets the first text needs, fetched in parallel with the stylesheet instead
				// of after it. Only a Vietnamese page needs the Vietnamese subset; an English page
				// leaves it to the unicode-range rule, which fetches it only for a character in range.
				fontPreload(latinFont),
				...(getLocale() === "vi" ? [fontPreload(vietnameseFont)] : []),
				{ rel: "stylesheet", href: appCss },
				...pwaHead.links,
			],
		};
	},
	component: Outlet,
	notFoundComponent: () => <NotFoundScreen />,
	errorComponent: RouteError,
	shellComponent: RootDocument,
});

function RootDocument({ children }: { children: ReactNode }) {
	const { theme, motion, rail } = Route.useRouteContext();
	return (
		<html
			lang={getLocale()}
			dir="ltr"
			data-theme={theme}
			data-motion={motion === "reduce" ? "reduce" : undefined}
			data-rail={rail ? "collapsed" : "open"}
		>
			<head>
				<HeadContent />
				{/* Written here because the head merger keeps one meta per name, and each scheme needs its own. */}
				{pwaHead.meta.map((meta) => (
					<meta key={meta.media} {...meta} />
				))}
			</head>
			<body>
				<MotionProvider initialPreference={motion}>
					<AppProviders>{children}</AppProviders>
				</MotionProvider>
				<Scripts />
			</body>
		</html>
	);
}
