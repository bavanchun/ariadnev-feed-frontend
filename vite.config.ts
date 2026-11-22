import { cloudflare } from "@cloudflare/vite-plugin";
import { paraglideVitePlugin } from "@inlang/paraglide-js";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import pkg from "./package.json" with { type: "json" };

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
	],
});
