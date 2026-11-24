import { resolve } from "node:path";
import { cloudflare } from "@cloudflare/vite-plugin";
import { paraglideVitePlugin } from "@inlang/paraglide-js";
import { type SerwistViteApi, serwist } from "@serwist/vite";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import pkg from "./package.json" with { type: "json" };

// @serwist/vite skips its own closeBundle when the top-level build is an SSR build, which is the
// case here because the Cloudflare plugin makes the Worker the main build. This runs the plugin's
// generator itself once the client environment has been written.
function serviceWorker(): Plugin[] {
	const [main, ...rest] = serwist({
		swSrc: "src/pwa/sw.ts",
		swDest: resolve("dist/client/sw.js"),
		globDirectory: resolve("dist/client"),
		globPatterns: ["**/*.{js,css,woff2}"],
		injectionPoint: "self.__SW_MANIFEST",
	});
	return [
		main,
		...rest,
		{
			name: "av:service-worker",
			apply: "build",
			enforce: "post",
			closeBundle: {
				sequential: true,
				order: "post",
				async handler() {
					if (this.environment.name === "client") {
						await (main.api as SerwistViteApi).generateSW();
					}
				},
			},
		},
	];
}

export default defineConfig({
	resolve: { tsconfigPaths: true },
	define: {
		__BUILD_VERSION__: JSON.stringify(pkg.version),
	},
	plugins: [
		// Keep these options equal to the flags of the `prepare` script in package.json:
		// both compile the same messages and must pick the locale the same way.
		paraglideVitePlugin({
			project: "./project.inlang",
			outdir: "./src/i18n/paraglide",
			strategy: ["cookie", "preferredLanguage", "baseLocale"],
		}),
		cloudflare({ viteEnvironment: { name: "ssr" } }),
		tailwindcss(),
		tanstackStart(),
		viteReact(),
		...serviceWorker(),
	],
});
