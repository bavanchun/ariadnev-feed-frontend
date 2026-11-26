import { themeColours } from "./theme-colors";

const colours = themeColours();

/** What the page head adds so the app can be installed: the manifest, the browser bar colour and the home screen icon. */
export const pwaHead = {
	meta: [
		{
			name: "theme-color",
			content: colours.dark,
			media: "(prefers-color-scheme: dark)",
		},
		{
			name: "theme-color",
			content: colours.light,
			media: "(prefers-color-scheme: light)",
		},
	],
	links: [
		{ rel: "manifest", href: "/manifest.webmanifest" },
		{ rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" },
	],
};
