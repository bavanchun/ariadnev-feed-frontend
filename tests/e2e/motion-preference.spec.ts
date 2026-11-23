import { expect, test } from "@playwright/test";

const motionCookie = "av-motion";

test("setMotionPreference sets the attribute and cookie and announces the change", async ({
	page,
}) => {
	await page.goto("/kit");
	await page.locator("#kit-layout").waitFor();
	await page.evaluate(() => {
		const log: string[] = [];
		(window as unknown as { __motionEvents: string[] }).__motionEvents = log;
		window.addEventListener("av-motion-change", (event) => {
			log.push((event as CustomEvent<string>).detail);
		});
	});
	const html = page.locator("html");
	const control = page.getByTestId("reduce-motion");
	const events = () =>
		page.evaluate(
			() => (window as unknown as { __motionEvents: string[] }).__motionEvents,
		);
	const cookie = async () =>
		(await page.context().cookies()).find((item) => item.name === motionCookie)
			?.value;

	await expect(html).not.toHaveAttribute("data-motion");
	await expect(control).toHaveAttribute("aria-pressed", "false");

	await control.click();
	await expect(html).toHaveAttribute("data-motion", "reduce");
	await expect(control).toHaveAttribute("aria-pressed", "true");
	expect(await cookie()).toBe("reduce");
	expect(await events()).toEqual(["reduce"]);

	await control.click();
	await expect(html).not.toHaveAttribute("data-motion");
	await expect(control).toHaveAttribute("aria-pressed", "false");
	expect(await cookie()).toBe("auto");
	expect(await events()).toEqual(["reduce", "auto"]);
});
