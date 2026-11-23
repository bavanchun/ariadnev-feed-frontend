import { scaleLinear } from "d3-scale";
import { area, line } from "d3-shape";
import { labelIndexes, niceTicks, textWidth } from "./chart-geometry";
import type { Series } from "./chart-series";

export type AreaOptions = {
	width: number;
	height: number;
	yTicks: number;
	zeroBased: boolean;
	/** Whether names sit at the line ends; used only when several series fit beside the plot. */
	directLabels: boolean;
	formatY: (value: number) => string;
};

export type AreaLayout = {
	width: number;
	height: number;
	margin: { l: number; r: number; t: number; b: number };
	plotWidth: number;
	plotHeight: number;
	ticks: { y: number; label: string; axis: boolean }[];
	xLabels: { index: number; x: number; anchor: "start" | "middle" | "end" }[];
	lines: string[];
	fills: string[];
	direct: { name: string; y: number }[];
	x: (index: number) => number;
	y: (value: number) => number;
};

/** Every number the area chart draws from: margins, scales, ticks, paths and end labels. */
export function areaLayout(
	list: readonly Series[],
	options: AreaOptions,
): AreaLayout {
	const { width, height } = options;
	const count = list[0]?.values.length ?? 0;
	let min = Number.POSITIVE_INFINITY;
	let max = Number.NEGATIVE_INFINITY;
	for (const series of list) {
		for (const value of series.values) {
			if (value < min) min = value;
			if (value > max) max = value;
		}
	}
	if (options.zeroBased) min = Math.min(0, min);
	const nice = niceTicks(min, max, options.yTicks);
	const yLabels = nice.ticks.map(options.formatY);
	const labelWidth = Math.max(0, ...yLabels.map(textWidth)) + 10;
	const direct =
		options.directLabels && list.length > 1 && list.length <= 4 && width >= 520;
	// Names get the room the longest needs (mono repository names run wide), up to a quarter.
	const directWidth = direct
		? Math.min(
				Math.max(130, width * 0.25),
				Math.max(0, ...list.map((series) => textWidth(series.name))) + 18,
			)
		: 0;
	const margin = { l: labelWidth, r: 10 + directWidth, t: 10, b: 28 };
	const plotWidth = Math.max(20, width - margin.l - margin.r);
	const plotHeight = Math.max(20, height - margin.t - margin.b);
	const xScale = scaleLinear()
		.domain([0, Math.max(1, count - 1)])
		.range([margin.l, margin.l + plotWidth]);
	const x = (index: number) =>
		count <= 1 ? margin.l + plotWidth / 2 : xScale(index);
	const yScale = scaleLinear()
		.domain([nice.lo, nice.hi])
		.range([margin.t + plotHeight, margin.t]);
	const y = (value: number) => yScale(value);
	const base = y(options.zeroBased ? Math.max(0, nice.lo) : nice.lo);

	const stroke = line<number>()
		.x((_, index) => x(index))
		.y((value) => y(value))
		.digits(1);
	const fill = area<number>()
		.x((_, index) => x(index))
		.y0(base)
		.y1((value) => y(value))
		.digits(1);

	const labels = labelIndexes(count, plotWidth, 84).map((index) => ({
		index,
		x: x(index),
		anchor:
			count > 1 && index === 0
				? ("start" as const)
				: index === count - 1 && count > 1
					? ("end" as const)
					: ("middle" as const),
	}));

	const ends = direct
		? list
				.map((series) => ({
					name: series.name,
					y: y(series.values[count - 1] ?? 0),
				}))
				.sort((a, b) => a.y - b.y)
		: [];
	for (let index = 1; index < ends.length; index++) {
		const previous = ends[index - 1];
		const current = ends[index];
		if (previous && current && current.y - previous.y < 15) {
			current.y = previous.y + 15;
		}
	}

	return {
		width,
		height,
		margin,
		plotWidth,
		plotHeight,
		ticks: nice.ticks.map((value, index) => ({
			y: y(value),
			label: yLabels[index] ?? "",
			axis: index === 0,
		})),
		xLabels: labels,
		lines: list.map((series) => stroke([...series.values]) ?? ""),
		fills: list.map((series) => fill([...series.values]) ?? ""),
		direct: ends,
		x,
		y,
	};
}
