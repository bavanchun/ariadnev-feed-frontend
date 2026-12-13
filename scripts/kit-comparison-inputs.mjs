// Decides whether a pull request can change what the design kit comparisons see. It reads the
// changed paths, one per line, on stdin and prints `run` or `skip`.
//
// The comparisons open `/kit` and the approved prototype. A change can reach them through:
// - a source file that `/kit`, the root route or the app layout imports, directly or through
//   other files (CSS `@import` included);
// - a message catalogue whose keys that code uses;
// - a fixed input: the prototype, public assets, the comparison tests and their helpers, the
//   dependencies, the build and test configuration, and this file.
// A path outside `src/` that is not listed as harmless counts as a change, so an unknown kind of
// file runs the comparisons rather than skipping them. An empty list runs them too.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, normalize, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = normalize(join(dirname(fileURLToPath(import.meta.url)), ".."));

const entryPoints = [
	"src/routes/_app/kit.tsx",
	"src/routes/__root.tsx",
	"src/routes/_app.tsx",
];

const fixedInputPrefixes = [
	".github/",
	"prototypes/",
	"public/",
	"project.inlang/",
	"src/components/",
	"src/features/kit/",
	"src/styles/",
	"tests/e2e/support/",
	"tests/e2e/visual/",
];

const fixedInputFiles = new Set([
	".nvmrc",
	"package.json",
	"playwright.config.ts",
	"pnpm-lock.yaml",
	"pnpm-workspace.yaml",
	"scripts/kit-comparison-inputs.mjs",
	"scripts/serve-prototype.mjs",
	"src/router.tsx",
	"src/server.ts",
	"tsconfig.json",
	"vite.config.ts",
	"wrangler.jsonc",
]);

// Paths outside src/ that cannot change a rendered pixel of /kit or the prototype.
const harmlessPrefixes = [
	".claude/",
	".policy/",
	"docs/",
	"openapi/",
	"scripts/",
	"tests/e2e/",
	"tests/unit/",
];

const harmlessFiles = new Set([
	".gitignore",
	"biome.json",
	"cliff.toml",
	"lefthook.yml",
	"orval.config.ts",
	"renovate.json",
	"vitest.config.ts",
]);

const codeExtensions = [".ts", ".tsx", ".js", ".mjs"];
const isCode = (file) =>
	codeExtensions.some((extension) => file.endsWith(extension));
const importPattern =
	/(?:import|export)\s[^"'`;]*?from\s*["']([^"']+)["']|import\s*["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g;
const cssImportPattern = /@import\s+["']([^"']+)["']/g;
// `import.meta.glob(...)` loads every matching module: the kit registry finds its sections and
// the palette finds every area's commands this way.
const globCallPattern = /import\.meta\.glob\b[^(]*\(\s*([^,)]*)/g;
const stringLiteralPattern = /^["']([^"']+)["']$/;

function toPosix(path) {
	return path.split(sep).join("/");
}

function isFile(path) {
	return existsSync(path) && statSync(path).isFile();
}

function resolveSpecifier(fromFile, specifier) {
	let base;
	if (specifier.startsWith("#/")) {
		base = join(root, "src", specifier.slice(2));
	} else if (specifier.startsWith(".")) {
		base = join(dirname(fromFile), specifier);
	} else {
		return undefined;
	}
	base = base.split("?")[0];
	const candidates = [
		base,
		...codeExtensions.map((extension) => `${base}${extension}`),
		...codeExtensions.map((extension) => join(base, `index${extension}`)),
	];
	if (base.endsWith(".js")) {
		candidates.push(`${base.slice(0, -3)}.ts`, `${base.slice(0, -3)}.tsx`);
	}
	return candidates.find(isFile);
}

function listFiles(dir) {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name);
		return entry.isDirectory() ? listFiles(path) : [path];
	});
}

function escapeRegExp(text) {
	return text.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
}

/** The files a relative, root (`/`) or `#/` glob in `fromFile` matches; `*` stays in one folder, `**` crosses. */
function expandGlob(fromFile, pattern) {
	let base;
	if (pattern.startsWith("#/")) {
		base = join(root, "src", pattern.slice(2));
	} else if (pattern.startsWith("/")) {
		// Vite reads a leading slash as the project root.
		base = join(root, pattern);
	} else if (pattern.startsWith(".")) {
		base = join(dirname(fromFile), pattern);
	}
	if (base === undefined) {
		throw new Error(
			`Unsupported import.meta.glob pattern "${pattern}" in ${fromFile}`,
		);
	}
	const absolute = toPosix(base);
	const staticPart = absolute.slice(0, absolute.indexOf("*"));
	const searchDir = staticPart.slice(0, staticPart.lastIndexOf("/"));
	if (!existsSync(searchDir)) {
		return [];
	}
	const matcher = new RegExp(
		`^${absolute
			.split("**/")
			.map((part) => part.split("*").map(escapeRegExp).join("[^/]*"))
			.join("(?:.*/)?")}$`,
	);
	return listFiles(searchDir).filter((file) => matcher.test(toPosix(file)));
}

/** Every repo-relative file reachable from the entry points. */
export function reachableFiles() {
	const seen = new Set();
	const pending = entryPoints.map((entry) => join(root, entry));
	while (pending.length > 0) {
		const file = pending.pop();
		if (seen.has(file) || !isFile(file)) {
			continue;
		}
		seen.add(file);
		const isCss = file.endsWith(".css");
		if (!isCss && !isCode(file)) {
			continue;
		}
		const text = readFileSync(file, "utf8");
		const pattern = isCss ? cssImportPattern : importPattern;
		for (const match of text.matchAll(pattern)) {
			const specifier = match.slice(1).find(Boolean);
			const resolved = specifier && resolveSpecifier(file, specifier);
			if (resolved) {
				pending.push(resolved);
			}
		}
		if (isCss) {
			continue;
		}
		for (const [, argument] of text.matchAll(globCallPattern)) {
			const literal = argument.trim().match(stringLiteralPattern);
			if (!literal) {
				throw new Error(
					`Cannot follow import.meta.glob(${argument.trim()}) in ${toPosix(relative(root, file))}`,
				);
			}
			pending.push(...expandGlob(file, literal[1]));
		}
	}
	return new Set([...seen].map((file) => toPosix(relative(root, file))));
}

/** The message areas, as folder names under src/i18n/messages/, that reachable code uses. */
export function usedMessageAreas(files) {
	const messagesDir = join(root, "src/i18n/messages");
	const areas = readdirSync(messagesDir).filter((name) =>
		statSync(join(messagesDir, name)).isDirectory(),
	);
	const code = [...files]
		.filter(isCode)
		.map((file) => readFileSync(join(root, file), "utf8"))
		.join("\n");
	return new Set(
		areas.filter((area) => {
			const prefix = `${area.replaceAll("-", "_")}_`;
			return code.includes(`m.${prefix}`) || code.includes(`m["${prefix}`);
		}),
	);
}

/** True when any of the changed repo-relative paths can change what the comparisons see. */
export function touchesKit(changedPaths) {
	const paths = changedPaths.map((path) => path.trim()).filter(Boolean);
	if (paths.length === 0) {
		return true;
	}
	const files = reachableFiles();
	let areas;
	return paths.some((path) => {
		if (
			fixedInputFiles.has(path) ||
			fixedInputPrefixes.some((prefix) => path.startsWith(prefix))
		) {
			return true;
		}
		if (path.startsWith("tests/e2e/") && basename(path).startsWith("kit-")) {
			return true;
		}
		if (path.startsWith("src/i18n/messages/")) {
			areas ??= usedMessageAreas(files);
			return areas.has(path.split("/")[3]);
		}
		if (path.startsWith("src/")) {
			return files.has(path);
		}
		return !(
			harmlessFiles.has(path) ||
			harmlessPrefixes.some((prefix) => path.startsWith(prefix)) ||
			(!path.includes("/") && path.endsWith(".md"))
		);
	});
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const input = readFileSync(0, "utf8");
	let decision;
	try {
		decision = touchesKit(input.split("\n")) ? "run" : "skip";
	} catch (error) {
		// A dependency this script cannot follow must not skip the comparisons.
		process.stderr.write(
			`kit-comparison-inputs: ${error.message}; running the comparisons\n`,
		);
		decision = "run";
	}
	process.stdout.write(`${decision}\n`);
}
