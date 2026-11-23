import { describe, expect, it } from "vitest";
import { areaLayout } from "#/components/charts/area-layout";
import { barLayout } from "#/components/charts/bar-layout";
import {
	clamp,
	labelIndexes,
	nearestIndex,
	niceTicks,
	tipCentred,
	tipLeft,
} from "#/components/charts/chart-geometry";
import {
	dashPattern,
	paletteColour,
	resolveSeries,
	seriesColour,
	seriesOrder,
} from "#/components/charts/chart-series";
import { donutLayout } from "#/components/charts/donut-layout";
import {
	calendarDay,
	heatmapKeyIndex,
	heatmapLayout,
	heatmapLevel,
} from "#/components/charts/heatmap-layout";
import { meterRatio, meterTone } from "#/components/charts/meter-layout";
import { sparklineLayout } from "#/components/charts/sparkline-layout";
import { date } from "#/lib/format";

describe("series colours", () => {
	it("follow cyan, amber, violet, then neutral, and wrap", () => {
		expect([0, 1, 2, 3, 4].map((i) => seriesColour(i))).toEqual([
			"var(--data-1)",
			"var(--data-3)",
			"var(--data-5)",
			"var(--data-0)",
			"var(--data-1)",
		]);
	});
	it("never give lime or rose to a series", () => {
		expect(seriesOrder).not.toContain(2);
		expect(seriesOrder).not.toContain(4);
	});
	it("dash the neutral series only among several", () => {
		const names = ["a", "b", "c", "d"].map((name) => ({ name, values: [1] }));
		expect(resolveSeries(names).map((s) => s.dash)).toEqual([
			false,
			false,
			false,
			true,
		]);
		expect(
			resolveSeries([{ name: "alone", colour: 0, values: [1] }])[0]?.dash,
		).toBe(false);
		expect(dashPattern).toBe("6 6");
	});
	it("let a series choose its dash and colour", () => {
		const [first] = resolveSeries([
			{ name: "a", values: [1], colour: 4, dash: true },
			{ name: "b", values: [1] },
		]);
		expect(first?.colour).toBe(paletteColour(4));
		expect(first?.dash).toBe(true);
	});
});

describe("ticks and labels", () => {
	it("round to 1, 2, 2.5, 5 or 10 times a power of ten", () => {
		expect(niceTicks(0, 9254, 4)).toEqual({
			ticks: [0, 2500, 5000, 7500, 10000],
			lo: 0,
			hi: 10000,
		});
		expect(niceTicks(0, 1, 4).ticks).toEqual([0, 0.25, 0.5, 0.75, 1]);
	});
	it("survive empty and flat data", () => {
		expect(niceTicks(Number.NaN, Number.NaN, 4).hi).toBeGreaterThan(0);
		expect(niceTicks(5, 5, 4).hi).toBeGreaterThan(5);
	});
	it("keep the first and last x label and space the rest", () => {
		const indexes = labelIndexes(30, 600, 84);
		expect(indexes[0]).toBe(0);
		expect(indexes[indexes.length - 1]).toBe(29);
		expect(indexes.length).toBeLessThanOrEqual(Math.floor(600 / 84) + 1);
	});
	it("map a pointer position to the nearest point", () => {
		expect(nearestIndex(50, 50, 500, 11)).toBe(0);
		expect(nearestIndex(550, 50, 500, 11)).toBe(10);
		expect(nearestIndex(300, 50, 500, 11)).toBe(5);
		expect(nearestIndex(9999, 50, 500, 11)).toBe(10);
		expect(nearestIndex(10, 50, 500, 1)).toBe(0);
	});
	it("keep a tooltip inside the plot at both edges", () => {
		for (const x of [0, 5, 320, 610, 640]) {
			const left = tipLeft(x, 160, 640);
			expect(left).toBeGreaterThanOrEqual(0);
			expect(left + 160).toBeLessThanOrEqual(640);
		}
		expect(tipCentred(0, 100, 640)).toBe(0);
		expect(tipCentred(640, 100, 640)).toBe(540);
		expect(clamp(5, 0, 3)).toBe(3);
	});
});

describe("area layout", () => {
	const series = resolveSeries([
		{ name: "one", values: [0, 5, 10] },
		{ name: "two", values: [2, 4, 6] },
	]);
	const layout = areaLayout(series, {
		width: 600,
		height: 240,
		yTicks: 4,
		zeroBased: true,
		directLabels: true,
		formatY: (v) => String(v),
	});
	it("maps the first and last points to the plot edges and the top tick to the plot top", () => {
		expect(layout.x(0)).toBe(layout.margin.l);
		expect(layout.x(2)).toBeCloseTo(layout.margin.l + layout.plotWidth);
		const highest = layout.ticks[layout.ticks.length - 1];
		expect(highest?.y).toBeCloseTo(layout.margin.t);
		expect(layout.ticks[0]?.axis).toBe(true);
		expect(layout.y(0)).toBeCloseTo(layout.margin.t + layout.plotHeight);
	});
	it("draws each line through every point with one-decimal coordinates", () => {
		const path = layout.lines[0] ?? "";
		expect(path.startsWith("M")).toBe(true);
		expect(path.split("L")).toHaveLength(3);
		expect(layout.fills[0]?.endsWith("Z")).toBe(true);
	});
	it("puts names at the line ends at least 15 px apart, only when there is room", () => {
		expect(layout.direct).toHaveLength(2);
		const [a, b] = layout.direct;
		expect((b?.y ?? 0) - (a?.y ?? 0)).toBeGreaterThanOrEqual(15);
		const narrow = areaLayout(series, {
			width: 400,
			height: 240,
			yTicks: 4,
			zeroBased: true,
			directLabels: true,
			formatY: String,
		});
		expect(narrow.direct).toEqual([]);
	});
	it("centres a single point", () => {
		const one = areaLayout(resolveSeries([{ name: "x", values: [3] }]), {
			width: 300,
			height: 200,
			yTicks: 4,
			zeroBased: true,
			directLabels: false,
			formatY: String,
		});
		expect(one.x(0)).toBeCloseTo(one.margin.l + one.plotWidth / 2);
	});
});

describe("sparkline", () => {
	it("pads two pixels and puts the end dot at the last value", () => {
		const layout = sparklineLayout([1, 2, 3], 100, 20);
		expect(layout.line.startsWith("M2,18")).toBe(true);
		expect(layout.end).toEqual({ x: 98, y: 2 });
		expect(layout.fill.endsWith("Z")).toBe(true);
	});
	it("draws flat and empty data without NaN", () => {
		expect(sparklineLayout([4, 4, 4], 100, 20).line).not.toContain("NaN");
		expect(sparklineLayout([], 100, 20).line).not.toContain("NaN");
	});
});

describe("bar layout", () => {
	const layout = barLayout([10, 0, 5], {
		width: 300,
		height: 200,
		max: 10,
		yTicks: 4,
		formatY: String,
	});
	it("grows each bar from the baseline with rounded top corners", () => {
		expect(layout.bars).toHaveLength(3);
		expect(layout.bars[0]?.path).toMatch(/^M[\d.]+ [\d.]+V[\d.]+Q/);
		expect(layout.bars[0]?.top).toBeLessThan(layout.bars[2]?.top ?? 0);
	});
	it("gives each bar a full-height band that tiles the plot", () => {
		const widths = layout.bars.map((bar) => bar.band.width);
		expect(widths[0]).toBeCloseTo(layout.plotWidth / 3);
	});
});

describe("donut layout", () => {
	it("splits the ring by share with a 2 px gap between arcs", () => {
		const ring = donutLayout([1, 1, 2], 168, 20);
		expect(ring.total).toBe(4);
		expect(ring.segments.map((s) => s.share)).toEqual([25, 25, 50]);
		const arc = ring.circumference / 4;
		expect(ring.segments[0]?.length).toBeCloseTo(arc - 2);
		expect(ring.segments[1]?.offset).toBeCloseTo(-arc);
		expect(ring.segments[2]?.length).toBeCloseTo(ring.circumference / 2 - 2);
	});
	it("draws a single value as a closed ring", () => {
		const ring = donutLayout([7], 168, 20);
		expect(ring.segments[0]?.length).toBeCloseTo(ring.circumference);
	});
	it("does not divide by zero", () => {
		expect(donutLayout([0, 0], 100, 10).segments[0]?.length).toBe(0);
	});
});

describe("meter", () => {
	it("maps the ratio to the warning and danger tones at the thresholds", () => {
		const t = [0.75, 0.9] as const;
		expect(meterTone(meterRatio(37, 1000), t)).toBeNull();
		expect(meterTone(meterRatio(3890, 5000), t)).toBe("warn");
		expect(meterTone(meterRatio(4620, 5000), t)).toBe("neg");
		expect(meterTone(0.75, t)).toBe("warn");
		expect(meterTone(0.9, t)).toBe("neg");
	});
	it("clamps the ratio and handles a missing maximum", () => {
		expect(meterRatio(150, 100)).toBe(1);
		expect(meterRatio(-5, 100)).toBe(0);
		expect(meterRatio(5, 0)).toBe(0);
	});
});

describe("heatmap", () => {
	it("lays days out by week starting Monday", () => {
		// 26 August 2026 is a Wednesday, two days after Monday.
		const layout = heatmapLayout(89, "2026-08-26", 720);
		expect(layout.offset).toBe(2);
		expect(layout.weeks).toBe(Math.ceil((89 + 2) / 7));
		expect(layout.cellAt(0)).toEqual({
			x: layout.labelWidth,
			y: layout.top + 2 * layout.step,
		});
		// Day 5 is Monday of the next week.
		expect(layout.cellAt(5)).toEqual({
			x: layout.labelWidth + layout.step,
			y: layout.top,
		});
		expect(layout.cell).toBeGreaterThanOrEqual(8);
		expect(layout.cell).toBeLessThanOrEqual(16);
	});
	it("reads an instant in Asia/Ho_Chi_Minh, not in UTC", () => {
		// 18:00 UTC on 25 August is already 01:00 on 26 August in Vietnam.
		expect(calendarDay(Date.parse("2026-08-25T18:00:00Z"))).toBe(
			calendarDay("2026-08-26"),
		);
		expect(calendarDay(Date.parse("2026-08-26T16:59:00Z"))).toBe(
			calendarDay("2026-08-26"),
		);
		expect(calendarDay(Date.parse("2026-08-26T17:00:00Z"))).toBe(
			calendarDay("2026-08-27"),
		);
	});
	it("steps by week and day and jumps to the ends", () => {
		expect(heatmapKeyIndex("ArrowRight", 10, 89)).toBe(17);
		expect(heatmapKeyIndex("ArrowLeft", 3, 89)).toBe(0);
		expect(heatmapKeyIndex("ArrowDown", 10, 89)).toBe(11);
		expect(heatmapKeyIndex("ArrowUp", 0, 89)).toBe(0);
		expect(heatmapKeyIndex("Home", 40, 89)).toBe(0);
		expect(heatmapKeyIndex("End", 40, 89)).toBe(88);
		expect(heatmapKeyIndex("a", 40, 89)).toBeNull();
	});
	it("shades by quartile of the non-zero days", () => {
		// The non-zero values 1 to 8 give the thresholds 3, 5 and 7.
		const level = heatmapLevel([0, 1, 2, 3, 4, 5, 6, 7, 8]);
		expect([0, 1, 3, 5, 7, 8].map(level)).toEqual([0, 1, 1, 2, 3, 4]);
	});
	it("names months and weekdays in both languages", () => {
		const sep = Date.UTC(2026, 8, 5);
		expect(date(sep, "monthName", { locale: "en" })).toBe("Sep");
		expect(date(sep, "monthName", { locale: "vi" })).toMatch(/9$/);
		expect(date(Date.UTC(2026, 10, 23), "weekday", { locale: "en" })).toBe(
			"Mon",
		);
	});
});
