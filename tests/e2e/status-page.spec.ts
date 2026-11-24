import { expect, test } from "@playwright/test";
import { waitForHydration } from "./support/hydration";

const localeCookie = "PARAGLIDE_LOCALE";

test("the status page answers 200 with the content already in the server HTML", async ({
	request,
}) => {
	const response = await request.get("/status");
	expect(response.status()).toBe(200);

	const html = await response.text();
	expect(html).toContain('<html lang="vi"');
	expect(html).toContain("AriadnevFeed");
	expect(html).toContain("Ứng dụng đang chạy.");
	expect(html).toContain('data-testid="build-version"');
});

test("the status page shows its content with JavaScript disabled", async ({
	browser,
}) => {
	const context = await browser.newContext({
		javaScriptEnabled: false,
		locale: "vi-VN",
	});
	const page = await context.newPage();
	await page.goto("/status");

	await expect(page.getByRole("heading", { level: 1 })).toHaveText(
		"AriadnevFeed",
	);
	await expect(page.getByTestId("status-message")).toHaveText(
		"Ứng dụng đang chạy.",
	);
	await expect(page.getByTestId("build-version")).not.toBeEmpty();
	await expect(page.getByTestId("current-locale")).toHaveText("Tiếng Việt");
	await context.close();
});

test("the language header selects the locale when there is no cookie", async ({
	browser,
}) => {
	const context = await browser.newContext({ locale: "en-US" });
	const page = await context.newPage();
	await page.goto("/status");

	await expect(page.locator("html")).toHaveAttribute("lang", "en");
	await expect(page.getByTestId("status-message")).toHaveText(
		"The application is running.",
	);
	await context.close();
});

test("the language switch changes the text and survives a reload", async ({
	page,
	context,
}) => {
	const t0 = Date.now();
	const say = (...parts: unknown[]) =>
		console.log("DIAG", `+${Date.now() - t0}ms`, ...parts);
	page.on("framenavigated", (frame) => {
		if (frame === page.mainFrame()) say("framenavigated", frame.url());
	});
	page.on("request", (request) => {
		if (request.resourceType() === "document")
			say(
				"document request",
				request.url(),
				request.headers().cookie ?? "no cookie",
			);
	});
	page.on("response", async (response) => {
		if (response.request().resourceType() === "document")
			say(
				"document response",
				response.status(),
				JSON.stringify(await response.allHeaders().catch(() => ({}))),
			);
	});
	page.on("console", (message) => {
		if (message.text().startsWith("PAGE ")) say(message.text());
		else if (message.type() === "error" || message.type() === "warning")
			say("console", message.type(), message.text().slice(0, 300));
	});
	page.on("pageerror", (error) =>
		say("pageerror", String(error).slice(0, 300)),
	);
	await page.addInitScript(() => {
		const log = (...parts: unknown[]) =>
			console.log("PAGE", Math.round(performance.now()), ...parts);
		const state = () =>
			JSON.stringify({
				lang: document.documentElement.lang,
				text: document.querySelector("[data-testid=status-message]")
					?.textContent,
				cookie: document.cookie,
				ready: document.readyState,
				hydrated: document.documentElement.dataset.hydrated,
				navigation: performance
					.getEntriesByType("navigation")
					.map((entry) => (entry as PerformanceNavigationTiming).type),
			});
		log("document start", state());
		for (const name of ["pagehide", "beforeunload", "visibilitychange"])
			window.addEventListener(name, () => log("event", name, state()));
		for (const method of ["pushState", "replaceState"] as const) {
			const original = history[method].bind(history);
			history[method] = (
				data: unknown,
				unused: string,
				url?: string | URL | null,
			) => {
				log("history", method, String(url));
				original(data, unused, url);
			};
		}
		new MutationObserver((records) => {
			for (const record of records)
				if (record.attributeName === "lang")
					log("lang attribute now", document.documentElement.lang, state());
		}).observe(document.documentElement, { attributes: true });
		setInterval(() => log("tick", state()), 500);
	});
	await page.goto("/status");
	await expect(page.getByTestId("status-message")).toHaveText(
		"Ứng dụng đang chạy.",
	);

	await waitForHydration(page);
	say("cookies before click", JSON.stringify(await context.cookies()));
	await page.getByTestId("locale-switch").click();
	say("cookies after click", JSON.stringify(await context.cookies()));
	await expect(page.getByTestId("status-message")).toHaveText(
		"The application is running.",
	);
	await expect(page.locator("html")).toHaveAttribute("lang", "en");
	await expect(page.getByTestId("current-locale")).toHaveText("English");

	const cookies = await context.cookies();
	expect(cookies.find((c) => c.name === localeCookie)?.value).toBe("en");

	await page.reload();
	await expect(page.getByTestId("status-message")).toHaveText(
		"The application is running.",
	);

	await waitForHydration(page);
	await page.getByTestId("locale-switch").click();
	await expect(page.getByTestId("status-message")).toHaveText(
		"Ứng dụng đang chạy.",
	);
});

test("the page loads nothing from another origin", async ({
	page,
	baseURL,
}) => {
	const origin = new URL(baseURL ?? "http://localhost").origin;
	const foreign: string[] = [];
	page.on("request", (request) => {
		const url = new URL(request.url());
		if (url.protocol.startsWith("http") && url.origin !== origin) {
			foreign.push(request.url());
		}
	});

	await page.goto("/status", { waitUntil: "networkidle" });
	expect(foreign).toEqual([]);
});
