import { test } from "@playwright/test";
import { expectNoAxeViolations } from "../support/axe";
import { waitForHydration } from "../support/hydration";

// The palette and the shortcuts help, open over the kit, in both themes.

for (const theme of ["dark", "light"] as const) {
	test.describe(`in the ${theme} theme`, () => {
		test.beforeEach(async ({ context, baseURL }) => {
			await context.addCookies([
				{ name: "av-theme", value: theme, url: baseURL as string },
			]);
		});

		test("the palette open with an empty query has no accessibility violations", async ({
			page,
		}) => {
			await page.goto("/kit");
			await waitForHydration(page);
			await page.keyboard.press("Control+K");
			await page.getByRole("dialog", { name: "Bảng lệnh" }).waitFor();
			await page.getByRole("option").first().waitFor();
			await expectNoAxeViolations(page);
		});

		test("the palette with a query and with no result has no accessibility violations", async ({
			page,
		}) => {
			await page.goto("/kit");
			await waitForHydration(page);
			await page.keyboard.press("Control+K");
			const dialog = page.getByRole("dialog", { name: "Bảng lệnh" });
			await dialog.getByRole("combobox").fill("xep hang");
			await page.getByRole("option").first().waitFor();
			await expectNoAxeViolations(page);
			await dialog.getByRole("combobox").fill("qqqqqq");
			await dialog.getByText("Không có kết quả").waitFor();
			await expectNoAxeViolations(page);
		});

		test("the shortcuts help has no accessibility violations", async ({
			page,
		}) => {
			await page.goto("/kit");
			await waitForHydration(page);
			await page.keyboard.press("?");
			await page.getByRole("dialog", { name: "Phím tắt" }).waitFor();
			await expectNoAxeViolations(page);
		});
	});
}
