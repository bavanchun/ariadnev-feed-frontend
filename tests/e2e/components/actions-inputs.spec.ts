import { expect, test } from "@playwright/test";
import { expectNoRunningMotion, expectSpecMotion } from "../support/motion";

// Behaviour of the action and form controls, exercised on the kit page where each is shown.

const openKit = async (page: import("@playwright/test").Page) => {
	await page.goto("/kit");
	await page.locator("#kit-actions-buttons").waitFor();
};

test("Enter and Space activate a button", async ({ page }) => {
	await openKit(page);
	const button = page
		.locator("#kit-actions-buttons button.bg-surface-3")
		.first();
	await button.evaluate((element) => {
		(window as unknown as { __clicks: number }).__clicks = 0;
		element.addEventListener("click", () => {
			(window as unknown as { __clicks: number }).__clicks++;
		});
	});
	await button.focus();
	await page.keyboard.press("Enter");
	await page.keyboard.press("Space");
	expect(
		await page.evaluate(
			() => (window as unknown as { __clicks: number }).__clicks,
		),
	).toBe(2);
});

test("a loading button is busy, keeps its width and takes no click", async ({
	page,
}) => {
	await openKit(page);
	const busy = page.locator("#kit-actions-buttons button[aria-busy='true']");
	await expect(busy).toHaveCount(1);
	await expect(busy).toHaveCSS("pointer-events", "none");
	await expect(busy).toHaveAttribute("tabindex", "-1");
	const hits = await busy.evaluate(async (element) => {
		let count = 0;
		document.addEventListener("click", (event) => {
			if (element.contains(event.target as Node)) count++;
		});
		const box = element.getBoundingClientRect();
		// A click at the button's centre lands on whatever lies under it, never on the button.
		document
			.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
			?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
		return {
			count,
			hit:
				document.elementFromPoint(
					box.x + box.width / 2,
					box.y + box.height / 2,
				) === element,
		};
	});
	expect(hits.hit).toBe(false);
	// The label is hidden, not removed, so the button keeps the width of its text.
	const idle = page
		.locator("#kit-actions-buttons button.bg-brand:not([aria-busy])")
		.first();
	expect((await busy.boundingBox())?.height).toBe(
		(await idle.boundingBox())?.height,
	);
});

test("chips toggle aria-pressed with Space and Enter, and a removable chip goes away", async ({
	page,
}) => {
	await openKit(page);
	const chip = page.locator("#kit-actions-chips button.av-chip").first();
	await chip.scrollIntoViewIfNeeded();
	await expect(chip).toHaveAttribute("aria-pressed", "true");
	await chip.focus();
	await page.keyboard.press("Space");
	await expect(chip).toHaveAttribute("aria-pressed", "false");
	await page.keyboard.press("Enter");
	await expect(chip).toHaveAttribute("aria-pressed", "true");

	const removable = page.locator("#kit-actions-chips .av-chip__remove");
	await expect(removable).toHaveCount(3);
	await removable.first().click();
	await expect(removable).toHaveCount(2);
});

test("a switch toggles with Space and reports its state", async ({ page }) => {
	await openKit(page);
	const toggle = page.getByRole("switch", {
		name: /Thông báo qua email|Email notifications/,
	});
	await toggle.scrollIntoViewIfNeeded();
	await expect(toggle).toHaveAttribute("aria-checked", "false");
	await toggle.focus();
	await page.keyboard.press("Space");
	await expect(toggle).toHaveAttribute("aria-checked", "true");
});

test("arrow keys move through the radios, the segments and the tabs", async ({
	page,
}) => {
	await openKit(page);
	const radios = page.getByRole("radiogroup");
	const week = radios.getByRole("radio").nth(1);
	await week.scrollIntoViewIfNeeded();
	await expect(week).toBeChecked();
	await week.focus();
	await page.keyboard.press("ArrowRight");
	await expect(radios.getByRole("radio").nth(2)).toBeChecked();

	const segmented = page.locator("#kit-inputs-selection .av-segmented").first();
	const items = segmented.locator("button");
	await expect(items.nth(1)).toHaveAttribute("aria-pressed", "true");
	await items.nth(1).focus();
	await page.keyboard.press("ArrowRight");
	await expect(items.nth(2)).toHaveAttribute("aria-pressed", "true");
	await page.keyboard.press("ArrowLeft");
	await expect(items.nth(1)).toHaveAttribute("aria-pressed", "true");

	const tabs = page.getByRole("tab");
	await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
	await tabs.first().focus();
	await page.keyboard.press("ArrowRight");
	await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
	await page.keyboard.press("End");
	await expect(tabs.last()).toHaveAttribute("aria-selected", "true");
	await page.keyboard.press("Home");
	await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
});

test("a select finds an option by typing, closes on Escape and returns focus to its trigger", async ({
	page,
}) => {
	await openKit(page);
	const trigger = page.locator("#kit-inputs-fields .av-select");
	await trigger.scrollIntoViewIfNeeded();
	await trigger.click();
	const popup = page.locator(".av-select-popup");
	await expect(popup).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(popup).toBeHidden();
	await expect(trigger).toBeFocused();

	await trigger.press("Enter");
	await expect(popup).toBeVisible();
	// Typing the first letters of "English" / "Tiếng Anh" moves to that option.
	const label = (await popup.getByRole("option").nth(1).textContent()) ?? "";
	await page.keyboard.type(label.slice(0, 2));
	await page.keyboard.press("Enter");
	await expect(popup).toBeHidden();
	await expect(trigger).toContainText(label);
	await expect(trigger).toBeFocused();
});

test("an input with an error describes itself and a field names its input", async ({
	page,
}) => {
	await openKit(page);
	const invalid = page.locator(
		"#kit-inputs-fields .av-input[aria-invalid='true']",
	);
	await expect(invalid).toHaveCount(1);
	// The server HTML already marks the input invalid; Base UI links it to its error once the
	// page hydrates, so the link is awaited, not read once.
	await expect(invalid).toHaveAttribute("aria-describedby", /\S/);
	const described = await invalid.getAttribute("aria-describedby");
	await expect(page.locator(`[id="${described}"]`)).toHaveAttribute(
		"role",
		"alert",
	);
	await expect(
		page.getByRole("textbox", { name: /Tên hiển thị|Display name/ }),
	).toBeVisible();
});

test("controls reach the minimum touch size on a coarse pointer", async ({
	browser,
	baseURL,
}) => {
	const context = await browser.newContext({
		baseURL: baseURL as string,
		hasTouch: true,
		isMobile: true,
		viewport: { width: 390, height: 844 },
	});
	const page = await context.newPage();
	await openKit(page);
	const minimum = 40;
	for (const selector of [
		"#kit-actions-buttons button.bg-brand",
		"#kit-inputs-fields .av-input",
		"#kit-inputs-fields .av-select",
		"#kit-inputs-selection .av-segmented__item",
	]) {
		const box = await page.locator(selector).first().boundingBox();
		expect(box?.height ?? 0, selector).toBeGreaterThanOrEqual(minimum);
	}
	const checkbox = await page
		.locator("#kit-inputs-selection .av-checkbox")
		.first()
		.boundingBox();
	expect(checkbox?.width).toBeGreaterThanOrEqual(24);
	await context.close();
});

test("pressing a button moves only what the motion spec allows and scales it to 0.97", async ({
	page,
}) => {
	await openKit(page);
	const button = page.locator("#kit-actions-buttons button.bg-brand").first();
	await button.scrollIntoViewIfNeeded();
	await expectSpecMotion(button, async () => {
		await button.hover();
		await page.mouse.down();
		await page.waitForTimeout(250);
		expect(await button.evaluate((el) => getComputedStyle(el).scale)).toBe(
			"0.97",
		);
		await page.mouse.up();
	});
});

test("toggling a switch moves only the knob and colours, over the spec's duration", async ({
	page,
}) => {
	await openKit(page);
	const toggle = page.getByRole("switch", {
		name: /Thông báo qua email|Email notifications/,
	});
	await toggle.scrollIntoViewIfNeeded();
	await expectSpecMotion(toggle, async () => {
		await toggle.click();
	});
});

test("choosing a segment or a tab keeps to the motion spec", async ({
	page,
}) => {
	await openKit(page);
	const segmented = page.locator("#kit-inputs-selection .av-segmented").first();
	await segmented.scrollIntoViewIfNeeded();
	await expectSpecMotion(segmented, async () => {
		await segmented.locator("button").nth(2).click();
	});
	const tabs = page.locator("#kit-inputs-selection .av-tabs");
	await expectSpecMotion(tabs, async () => {
		await tabs.getByRole("tab").nth(2).click();
	});
});

test("@motion switching tabs and toggling a switch start no animation under reduced motion", async ({
	page,
}) => {
	await openKit(page);
	const tabs = page.locator("#kit-inputs-selection .av-tabs");
	await tabs.scrollIntoViewIfNeeded();
	await tabs.getByRole("tab").nth(3).click();
	await expectNoRunningMotion(page);
	const toggle = page.getByRole("switch", {
		name: /Thông báo qua email|Email notifications/,
	});
	await toggle.click();
	await expectNoRunningMotion(page);
	await page
		.locator("#kit-actions-buttons button[aria-busy='true']")
		.scrollIntoViewIfNeeded();
	await expectNoRunningMotion(page);
});

// The spec allows colour changes, whatever name the browser reports them under, and nothing
// that changes layout.
for (const [name, property, from, to, passes] of [
	["a border-colour transition", "border-color", "red", "blue", true],
	["a width transition", "width", "10px", "40px", false],
] as const) {
	test(`the motion check ${passes ? "accepts" : "rejects"} ${name}`, async ({
		page,
	}) => {
		await openKit(page);
		await page.evaluate(
			({ property, from }) => {
				const probe = document.createElement("div");
				probe.id = "motion-probe";
				probe.style.cssText = `border: 2px solid ${property === "width" ? "black" : from}; width: ${property === "width" ? from : "10px"}; height: 10px; transition: ${property} var(--dur-2) linear;`;
				document.body.append(probe);
			},
			{ property, from },
		);
		const probe = page.locator("#motion-probe");
		const run = expectSpecMotion(probe, async () => {
			await probe.evaluate(
				(element, { property, to }) => {
					element.style.setProperty(property, to);
				},
				{ property, to },
			);
		});
		if (passes) await run;
		else await expect(run).rejects.toThrow();
	});
}
