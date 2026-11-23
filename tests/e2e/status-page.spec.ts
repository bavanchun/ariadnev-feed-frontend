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
	await page.goto("/status");
	await expect(page.getByTestId("status-message")).toHaveText(
		"Ứng dụng đang chạy.",
	);

	await waitForHydration(page);
	await page.getByTestId("locale-switch").click();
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
