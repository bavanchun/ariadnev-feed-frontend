#!/usr/bin/env node
// Measures the scripts each route asks for before its first contentful paint, and all the
// scripts it asks for by the end of its first load, against a running production build.
//
// Usage: node scripts/measure-first-load.mjs --base http://localhost:4173 [--runs 3]
//        [--json out.json] / /feed /home
//
// Each run opens the route in a new browser context with no cache and no service worker, on a
// phone-sized screen with the network and CPU slowed as Lighthouse's mobile profile does
// (150 ms round trip, 1.6 Mbit/s down, 750 kbit/s up, CPU four times slower). The browser's
// resource timings say when each script was requested; a script counts as "before first paint"
// when its request started before the first contentful paint. Sizes are the gzip size (zlib
// level 9) of each file as the server sends it, so they match what a compressing server sends
// whatever compression the preview server applies.
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { gzipSync } from "node:zlib";
import { chromium } from "@playwright/test";

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		base: { type: "string" },
		runs: { type: "string", default: "3" },
		json: { type: "string" },
	},
});

if (!values.base) {
	console.error("--base <origin of the running preview> is required");
	process.exit(2);
}
const base = new URL(values.base);
const runs = Number(values.runs);
if (!Number.isInteger(runs) || runs < 1) {
	console.error(`--runs must be a positive integer, got "${values.runs}"`);
	process.exit(2);
}
const routes = positionals.length ? positionals : ["/", "/feed", "/home"];
for (const route of routes) {
	if (!route.startsWith("/")) {
		console.error(`a route starts with "/", got "${route}"`);
		process.exit(2);
	}
}

const gzipCache = new Map();
/** The gzip size of a script as the server sends it, fetched once per address. */
async function gzipBytes(url) {
	if (!gzipCache.has(url)) {
		const response = await fetch(url);
		if (!response.ok) throw new Error(`${url} answered ${response.status}`);
		const body = Buffer.from(await response.arrayBuffer());
		gzipCache.set(url, gzipSync(body, { level: 9 }).length);
	}
	return gzipCache.get(url);
}

const kb = (bytes) => Math.round(bytes / 10) / 100;

async function measure(browser, route) {
	const context = await browser.newContext({
		serviceWorkers: "block",
		viewport: { width: 412, height: 823 },
		deviceScaleFactor: 1.75,
		isMobile: true,
		hasTouch: true,
		locale: "vi-VN",
	});
	try {
		const page = await context.newPage();
		// Layout shifts are only reported to an observer, so one listens from the first byte.
		await page.addInitScript(() => {
			window.__layoutShift = 0;
			new PerformanceObserver((list) => {
				for (const entry of list.getEntries()) {
					if (!entry.hadRecentInput) window.__layoutShift += entry.value;
				}
			}).observe({ type: "layout-shift", buffered: true });
		});
		const cdp = await context.newCDPSession(page);
		await cdp.send("Network.enable");
		await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
		await cdp.send("Network.emulateNetworkConditions", {
			offline: false,
			latency: 150,
			downloadThroughput: (1.6 * 1024 * 1024) / 8,
			uploadThroughput: (750 * 1024) / 8,
		});
		await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
		const response = await page.goto(new URL(route, base).href, {
			waitUntil: "load",
		});
		if (!response?.ok()) {
			throw new Error(`${route} answered ${response?.status() ?? "nothing"}`);
		}
		await page.waitForLoadState("networkidle");
		const timings = await page.evaluate(() => ({
			// Layout shifts not caused by input, summed over the whole load.
			cls: window.__layoutShift,
			fcp:
				performance.getEntriesByName("first-contentful-paint")[0]?.startTime ??
				null,
			scripts: performance
				.getEntriesByType("resource")
				.filter((entry) => new URL(entry.name).pathname.endsWith(".js"))
				.map((entry) => ({ url: entry.name, start: entry.startTime })),
		}));
		if (timings.fcp === null) throw new Error(`${route} never painted`);
		const scripts = await Promise.all(
			timings.scripts
				.filter((script) => new URL(script.url).origin === base.origin)
				.map(async (script) => ({
					path: new URL(script.url).pathname,
					start: script.start,
					gzip: await gzipBytes(script.url),
				})),
		);
		const beforePaint = scripts.filter((script) => script.start < timings.fcp);
		const sum = (list) =>
			list.reduce((total, script) => total + script.gzip, 0);
		return {
			finalPath: new URL(page.url()).pathname,
			fcp: Math.round(timings.fcp),
			cls: Math.round(timings.cls * 1000) / 1000,
			beforePaint: { count: beforePaint.length, gzip: sum(beforePaint) },
			firstLoad: { count: scripts.length, gzip: sum(scripts) },
			largest: [...beforePaint]
				.sort((a, b) => b.gzip - a.gzip)
				.slice(0, 8)
				.map(
					(script) =>
						`${script.path.replace(/^\/assets\//, "")} ${kb(script.gzip)}`,
				),
		};
	} finally {
		await context.close();
	}
}

const browser = await chromium.launch();
const results = {};
try {
	for (const route of routes) {
		results[route] = [];
		for (let run = 0; run < runs; run += 1) {
			results[route].push(await measure(browser, route));
		}
	}
} finally {
	await browser.close();
}

const median = (numbers) =>
	[...numbers].sort((a, b) => a - b)[Math.floor(numbers.length / 2)];
console.log(
	"| Route | Lands on | Runs | Scripts before first paint | gzip kB before first paint (runs) | Scripts by load | gzip kB by load (runs) | FCP ms (median) | CLS (runs) |",
);
console.log("|---|---|---|---|---|---|---|---|---|");
for (const [route, list] of Object.entries(results)) {
	console.log(
		`| \`${route}\` | \`${list[0].finalPath}\` | ${list.length} | ${list.map((r) => r.beforePaint.count).join(" / ")} | ${list.map((r) => kb(r.beforePaint.gzip)).join(" / ")} | ${list.map((r) => r.firstLoad.count).join(" / ")} | ${list.map((r) => kb(r.firstLoad.gzip)).join(" / ")} | ${median(list.map((r) => r.fcp))} | ${list.map((r) => r.cls).join(" / ")} |`,
	);
}
for (const [route, list] of Object.entries(results)) {
	console.log(
		`\nLargest before first paint, ${route} (first run, gzip kB): ${list[0].largest.join(", ")}`,
	);
}
if (values.json) {
	writeFileSync(values.json, `${JSON.stringify(results, null, "\t")}\n`);
}
