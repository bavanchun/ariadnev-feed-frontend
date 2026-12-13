import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const runtime = vi.hoisted(() => ({
	current: "vi" as "vi" | "en",
	setLocale: vi.fn(),
}));

vi.mock("#/i18n/paraglide/runtime.js", () => ({
	cookieName: "PARAGLIDE_LOCALE",
	getLocale: () => runtime.current,
	setLocale: runtime.setLocale,
}));

import { switchLocale } from "#/lib/locale/switch-locale";

describe("switchLocale", () => {
	const reload = vi.fn();

	beforeEach(() => {
		runtime.current = "vi";
		runtime.setLocale.mockReset();
		reload.mockReset();
		vi.stubGlobal("window", { location: { reload } });
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("stores the choice but does not reload when the page already speaks that language", async () => {
		await switchLocale("vi");
		expect(runtime.setLocale).toHaveBeenCalledWith("vi", { reload: false });
		expect(reload).not.toHaveBeenCalled();
	});

	it("reloads only after the cookie store has answered", async () => {
		let answer: () => void = () => {};
		const get = vi.fn(
			() =>
				new Promise<undefined>(
					(resolve) => (answer = () => resolve(undefined)),
				),
		);
		vi.stubGlobal("cookieStore", { get });

		const done = switchLocale("en");
		await Promise.resolve();
		expect(runtime.setLocale).toHaveBeenCalledWith("en", { reload: false });
		expect(get).toHaveBeenCalledWith("PARAGLIDE_LOCALE");
		expect(reload).not.toHaveBeenCalled();

		answer();
		await done;
		expect(reload).toHaveBeenCalledTimes(1);
	});

	it("reloads at once in a browser without the cookie store", async () => {
		await switchLocale("en");
		expect(runtime.setLocale).toHaveBeenCalledWith("en", { reload: false });
		expect(reload).toHaveBeenCalledTimes(1);
	});

	it("reloads even when the cookie store refuses the read", async () => {
		vi.stubGlobal("cookieStore", {
			get: () => Promise.reject(new Error("no")),
		});
		await switchLocale("en");
		expect(reload).toHaveBeenCalledTimes(1);
	});
});
