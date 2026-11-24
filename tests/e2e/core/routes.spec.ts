import { expect, test } from "@playwright/test";

// The public core screens render on the server in both languages. Their APIs do not exist yet,
// so each shows its page header and the designed unavailable state, and calls no API.

const routes = [
	{
		path: "/rankings",
		heading: { vi: "Xếp hạng tăng trưởng", en: "Growth rankings" },
		unavailable: {
			vi: "Bảng xếp hạng chưa dùng được",
			en: "Rankings are not available yet",
		},
	},
	{
		path: "/repos/astral-sh/uv",
		heading: { vi: "astral-sh/uv", en: "astral-sh/uv" },
		unavailable: {
			vi: "Trang repo chưa dùng được",
			en: "Repository pages are not available yet",
		},
	},
	{
		path: "/feed",
		heading: { vi: "Tin công nghệ", en: "Tech news" },
		unavailable: {
			vi: "Tin công nghệ chưa dùng được",
			en: "News items are not available yet",
		},
	},
	{
		path: "/feed/some-story",
		heading: { vi: "Tin công nghệ", en: "Tech news" },
		unavailable: {
			vi: "Tin công nghệ chưa dùng được",
			en: "News items are not available yet",
		},
	},
	{
		path: "/search?q=uv",
		heading: { vi: "Tìm kiếm", en: "Search" },
		unavailable: {
			vi: "Kết quả tìm kiếm chưa dùng được",
			en: "Search results are not available yet",
		},
	},
	{
		path: "/compare",
		heading: { vi: "So sánh repo", en: "Compare repositories" },
		unavailable: {
			vi: "So sánh repo chưa dùng được",
			en: "Comparisons are not available yet",
		},
	},
	{
		path: "/digest",
		heading: { vi: "Bản tin hằng ngày", en: "Daily digest" },
		unavailable: {
			vi: "Bản tin tóm tắt chưa dùng được",
			en: "Digests are not available yet",
		},
	},
	{
		path: "/digest/2026-11-22",
		heading: { vi: "Bản tin theo ngày", en: "Digest by day" },
		unavailable: {
			vi: "Bản tin tóm tắt chưa dùng được",
			en: "Digests are not available yet",
		},
	},
] as const;

for (const locale of ["vi", "en"] as const) {
	for (const route of routes) {
		test(`${route.path} renders on the server with its unavailable state in ${locale}`, async ({
			page,
			context,
			baseURL,
			request,
		}) => {
			await context.addCookies([
				{ name: "PARAGLIDE_LOCALE", value: locale, url: baseURL as string },
			]);
			const response = await request.get(route.path, {
				headers: { cookie: `PARAGLIDE_LOCALE=${locale}` },
			});
			expect(response.status()).toBe(200);
			// The server's own HTML already carries the screen: no script has run yet.
			const html = await response.text();
			expect(html).toContain(route.unavailable[locale]);

			await page.goto(route.path);
			await expect(page.getByRole("heading", { level: 1 })).toContainText(
				route.heading[locale],
			);
			await expect(
				page.getByRole("heading", { name: route.unavailable[locale] }),
			).toBeVisible();
		});
	}
}

test("the search field stays usable and keeps the query in the address", async ({
	page,
}) => {
	await page.goto("/search");
	await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
	const field = page.getByRole("combobox");
	await field.fill("rust");
	await expect(page).toHaveURL(/\/search\?q=rust/);
	await page.reload();
	await expect(page.getByRole("combobox")).toHaveValue("rust");
});

for (const path of [
	"/repos/-/uv",
	"/repos/astral-sh/..",
	"/digest/2026-13-40",
	"/digest/not-a-date",
	"/digest/2026-02-30",
]) {
	test(`${path} answers 404, not a crash`, async ({ page, request }) => {
		expect((await request.get(path)).status()).toBe(404);
		await page.goto(path);
		await expect(page.locator(".sx-h1")).toBeVisible();
	});
}
