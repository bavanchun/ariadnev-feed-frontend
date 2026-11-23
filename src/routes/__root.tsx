import latinFont from "@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2?url";
import vietnameseFont from "@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-vietnamese-wght-normal.woff2?url";
import {
	createRootRoute,
	HeadContent,
	Outlet,
	Scripts,
} from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import type { ReactNode } from "react";
import { m } from "#/i18n/paraglide/messages.js";
import { getLocale } from "#/i18n/paraglide/runtime.js";
import {
	MOTION_COOKIE,
	type MotionPreference,
	MotionProvider,
	parseMotionPreference,
} from "#/lib/motion";
import { parseTheme, THEME_COOKIE, type Theme } from "#/lib/theme";
import appCss from "#/styles/app.css?url";

type RenderPreferences = { theme: Theme; motion: MotionPreference };

// Read on the server from the request cookies, so the first byte of HTML already carries the
// visitor's theme and motion setting and the page never flashes the wrong theme.
const getRenderPreferences = createServerFn({ method: "GET" }).handler(
	(): RenderPreferences => ({
		theme: parseTheme(getCookie(THEME_COOKIE)),
		motion: parseMotionPreference(getCookie(MOTION_COOKIE)),
	}),
);

// In the browser the attributes on <html> are the source of truth: setTheme and the motion
// setting change them directly, so a navigation never resets them from a stale value.
function readRenderPreferences(): RenderPreferences {
	const { theme, motion } = document.documentElement.dataset;
	return {
		theme: parseTheme(theme),
		motion: parseMotionPreference(motion),
	};
}

const fontPreload = (href: string) => ({
	rel: "preload",
	as: "font",
	type: "font/woff2",
	href,
	crossOrigin: "anonymous" as const,
});

export const Route = createRootRoute({
	beforeLoad: async () =>
		typeof document === "undefined"
			? await getRenderPreferences()
			: readRenderPreferences(),
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{ name: "viewport", content: "width=device-width, initial-scale=1" },
			{ title: m.common_app_name() },
		],
		links: [
			// The subsets the first text needs, fetched in parallel with the stylesheet instead
			// of after it. Only a Vietnamese page needs the Vietnamese subset; an English page
			// leaves it to the unicode-range rule, which fetches it only for a character in range.
			fontPreload(latinFont),
			...(getLocale() === "vi" ? [fontPreload(vietnameseFont)] : []),
			{ rel: "stylesheet", href: appCss },
		],
	}),
	component: Outlet,
	shellComponent: RootDocument,
});

function RootDocument({ children }: { children: ReactNode }) {
	const { theme, motion } = Route.useRouteContext();
	return (
		<html
			lang={getLocale()}
			dir="ltr"
			data-theme={theme}
			data-motion={motion === "reduce" ? "reduce" : undefined}
		>
			<head>
				<HeadContent />
			</head>
			<body>
				<MotionProvider initialPreference={motion}>{children}</MotionProvider>
				<Scripts />
			</body>
		</html>
	);
}
