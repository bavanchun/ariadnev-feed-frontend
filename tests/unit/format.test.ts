import { describe, expect, it } from "vitest";
import { compact, date, number, percent, relative, signed } from "#/lib/format";

const vi = { locale: "vi" } as const;
const en = { locale: "en" } as const;
const minus = "−";

describe("number", () => {
	it("groups digits by locale", () => {
		expect(number(1234567.5, vi)).toBe("1.234.567,5");
		expect(number(1234567.5, en)).toBe("1,234,567.5");
	});
	it("uses the true minus sign and handles zero", () => {
		expect(number(-1234, vi)).toBe(`${minus}1.234`);
		expect(number(-1234, en)).toBe(`${minus}1,234`);
		expect(number(0, vi)).toBe("0");
	});
	it("passes Intl options through", () => {
		expect(number(0.5, { ...en, style: "percent" })).toBe("50%");
	});
});

describe("compact", () => {
	it("writes the scale out", () => {
		expect(compact(38400, vi)).toBe("38,4 nghìn");
		expect(compact(38400, en)).toBe("38.4 thousand");
		expect(compact(2_500_000, en)).toBe("2.5 million");
	});
	it("keeps figures under a thousand whole", () => {
		expect(compact(842.4, vi)).toBe("842");
		expect(compact(0, en)).toBe("0");
	});
	it("uses the true minus sign", () => {
		expect(compact(-38400, en)).toBe(`${minus}38.4 thousand`);
		expect(compact(-38400, vi)).toBe(`${minus}38,4 nghìn`);
	});
});

describe("percent", () => {
	it("takes a value already in percent", () => {
		expect(percent(12.5, vi)).toBe("12,5%");
		expect(percent(12.5, en)).toBe("12.5%");
		expect(percent(12, en)).toBe("12%");
	});
	it("caps and fixes the decimals", () => {
		expect(percent(12.345, { ...en, digits: 2 })).toBe("12.35%");
		expect(percent(12, { ...en, digits: 1, fixed: true })).toBe("12.0%");
		expect(percent(12, { ...vi, digits: 1, fixed: true })).toBe("12,0%");
	});
	it("signs when asked, with the true minus", () => {
		expect(percent(12.5, { ...en, signed: true })).toBe("+12.5%");
		expect(percent(-12.5, { ...en, signed: true })).toBe(`${minus}12.5%`);
		expect(percent(-12.5, { ...vi, signed: true })).toBe(`${minus}12,5%`);
		expect(percent(0, { ...en, signed: true })).toBe("0%");
		expect(percent(-3, en)).toBe(`${minus}3%`);
	});
});

describe("signed", () => {
	it("always shows the sign except for zero", () => {
		expect(signed(5, vi)).toBe("+5");
		expect(signed(-5, vi)).toBe(`${minus}5`);
		expect(signed(-5, en)).toBe(`${minus}5`);
		expect(signed(0, en)).toBe("0");
		expect(signed(1234.5, en)).toBe("+1,234.5");
	});
});

describe("date", () => {
	// 08:30 on 23 November 2026 in Vietnam, which is 01:30 UTC the same day.
	const anchor = new Date("2026-11-23T08:30:00+07:00");

	it("formats every style in Vietnamese", () => {
		expect(date(anchor, "short", vi)).toBe("23/11/2026");
		expect(date(anchor, "medium", vi)).toBe("23 thg 11, 2026");
		expect(date(anchor, "long", vi)).toBe("Thứ Hai, 23 tháng 11, 2026");
		expect(date(anchor, "day", vi)).toBe("23 thg 11");
		expect(date(anchor, "month", vi)).toBe("thg 11 2026");
		expect(date(anchor, "time", vi)).toBe("08:30");
		expect(date(anchor, "datetime", vi)).toBe("08:30 23 thg 11");
		expect(date(anchor, "weekday", vi)).toBe("Thứ 2");
	});

	it("formats every style in English", () => {
		expect(date(anchor, "short", en)).toBe("11/23/2026");
		expect(date(anchor, "medium", en)).toBe("Nov 23, 2026");
		expect(date(anchor, "long", en)).toBe("Monday, November 23, 2026");
		expect(date(anchor, "day", en)).toBe("Nov 23");
		expect(date(anchor, "month", en)).toBe("Nov 2026");
		expect(date(anchor, "time", en)).toBe("08:30");
		expect(date(anchor, "datetime", en)).toBe("Nov 23, 08:30");
		expect(date(anchor, "weekday", en)).toBe("Mon");
	});

	it("defaults to the medium style", () => {
		expect(date(anchor, undefined, en)).toBe("Nov 23, 2026");
	});

	it("always reads in Vietnam's time zone", () => {
		// 20:30 UTC on the 22nd is already 03:30 on the 23rd in Vietnam.
		expect(date("2026-11-22T20:30:00Z", "datetime", en)).toBe("Nov 23, 03:30");
		expect(date(Date.parse("2026-11-22T20:30:00Z"), "short", en)).toBe(
			"11/23/2026",
		);
	});
});

describe("relative", () => {
	const now = new Date("2026-11-23T08:30:00+07:00");
	const ago = (ms: number) => new Date(now.getTime() - ms);
	const minute = 60_000;
	const hour = 60 * minute;
	const day = 24 * hour;

	it("reads in English", () => {
		expect(relative(now, { ...en, now })).toBe("now");
		expect(relative(ago(5 * minute), { ...en, now })).toBe("5 minutes ago");
		expect(relative(ago(3 * hour), { ...en, now })).toBe("3 hours ago");
		expect(relative(ago(day), { ...en, now })).toBe("yesterday");
		expect(relative(ago(3 * day), { ...en, now })).toBe("3 days ago");
		expect(relative(ago(14 * day), { ...en, now })).toBe("2 weeks ago");
		expect(relative(ago(90 * day), { ...en, now })).toBe("3 months ago");
		expect(relative(ago(800 * day), { ...en, now })).toBe("2 years ago");
		expect(relative(ago(-2 * hour), { ...en, now })).toBe("in 2 hours");
	});

	it("reads in Vietnamese", () => {
		expect(relative(ago(5 * minute), { ...vi, now })).toBe("5 phút trước");
		expect(relative(ago(3 * hour), { ...vi, now })).toBe("3 giờ trước");
		expect(relative(ago(day), { ...vi, now })).toBe("Hôm qua");
		expect(relative(ago(-2 * hour), { ...vi, now })).toBe("sau 2 giờ nữa");
	});

	it("accepts a timestamp or an ISO string for both arguments", () => {
		expect(
			relative(now.getTime() - 5 * minute, { ...en, now: now.toISOString() }),
		).toBe("5 minutes ago");
	});
});
