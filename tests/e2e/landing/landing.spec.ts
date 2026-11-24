import { expect, test } from "@playwright/test";
import { waitForHydration } from "../support/hydration";

test("the landing page is in the server HTML in Vietnamese", async ({
	request,
}) => {
	const response = await request.get("/");
	expect(response.status()).toBe(200);
	const html = await response.text();
	expect(html).toContain('<html lang="vi"');
	expect(html).toContain("Hôm nay, mã nguồn mở nào đang lên?");
	expect(html).toContain('id="wl-how"');
	expect(html).toContain('id="wl-privacy"');
});

test("the landing page speaks English when the browser asks for it", async ({
	browser,
}) => {
	const context = await browser.newContext({ locale: "en-US" });
	const page = await context.newPage();
	await page.goto("/");
	await expect(page.locator("html")).toHaveAttribute("lang", "en");
	await expect(page.locator(".wl-h1")).toHaveText(
		"What's rising in open source today?",
	);
	await context.close();
});

test("a visitor's calls to action lead to sign-up, rankings and sign-in", async ({
	page,
}) => {
	await page.goto("/");
	const hero = page.locator(".wl-hero__act");
	await expect(
		hero.getByRole("link", { name: "Tạo tài khoản" }),
	).toHaveAttribute("href", "/sign-up");
	await expect(
		hero.getByRole("link", { name: "Xem xếp hạng hôm nay" }),
	).toHaveAttribute("href", "/rankings");
	await expect(hero.getByRole("link", { name: "Đăng nhập" })).toHaveAttribute(
		"href",
		"/sign-in",
	);
	await expect(
		page.locator(".wi-head").getByRole("link", { name: "Tạo tài khoản" }),
	).toHaveAttribute("href", "/sign-up");
});

test("the landing never shows the unavailable message or invented data", async ({
	page,
}) => {
	await page.goto("/");
	await expect(page.locator(".wl-board .wl-ph").first()).toBeVisible();
	await expect(page.locator(".wl-item .wl-ph").first()).toBeVisible();
	await expect(page.locator(".wl-mini .wl-ph").first()).toBeVisible();
	await expect(page.locator(".wl-board__title")).toBeVisible();
	await expect(page.locator(".empty")).toHaveCount(0);
	await expect(page.locator(".wl-ill__label").first()).toBeVisible();
});

test("a section link scrolls to the section and puts focus on its heading", async ({
	page,
}) => {
	await page.goto("/");
	await waitForHydration(page);
	await page
		.locator(".wi-head__nav")
		.getByRole("button", { name: "Cho agent" })
		.click();
	await expect(page.locator("#wl-agents-h")).toBeFocused();
	await expect(page.locator("#wl-agents")).toBeInViewport();
});

test("the agents tabs move with the arrow keys and name the interface", async ({
	page,
}) => {
	await page.goto("/");
	await waitForHydration(page);
	const rest = page.getByRole("tab", { name: "REST API" });
	await rest.focus();
	await page.keyboard.press("ArrowRight");
	await expect(page.getByRole("tab", { name: "MCP" })).toBeFocused();
	await expect(page.getByRole("tab", { name: "MCP" })).toHaveAttribute(
		"aria-selected",
		"true",
	);
	await expect(page.getByRole("tabpanel")).toContainText("mcpServers");
	await expect(page.locator(".wl-agents__sample")).toContainText("chưa có");
});

test("the privacy table holds three columns and the phone shows blocks", async ({
	page,
}) => {
	await page.goto("/");
	await expect(page.locator(".wl-privacy__table")).toBeVisible();
	await expect(page.locator(".wl-pv")).toBeHidden();
	await page.setViewportSize({ width: 390, height: 844 });
	await expect(page.locator(".wl-privacy__table")).toBeHidden();
	await expect(page.locator(".wl-pv")).toBeVisible();
});

test("the status page answers at /status and the landing at /", async ({
	request,
}) => {
	expect((await request.get("/status")).status()).toBe(200);
	const html = await (await request.get("/")).text();
	expect(html).not.toContain('data-testid="status-message"');
});

test("under reduced motion a section link jumps without scrolling smoothly @motion", async ({
	page,
}) => {
	await page.goto("/");
	await waitForHydration(page);
	await page
		.locator(".wi-head__nav")
		.getByRole("button", { name: "Riêng tư" })
		.click();
	await expect(page.locator("#wl-privacy-h")).toBeFocused();
	// An instant jump has arrived by the next frame; a smooth one would still be on its way.
	await page.evaluate(
		() => new Promise((resolve) => requestAnimationFrame(resolve)),
	);
	await expect(page.locator("#wl-privacy")).toBeInViewport();
});

test("the landing page loads nothing from another origin", async ({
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

	await page.goto("/", { waitUntil: "networkidle" });
	expect(foreign).toEqual([]);
});
