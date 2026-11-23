import { scaleLinear } from "d3-scale";
import { labelIndexes, niceTicks, textWidth } from "./chart-geometry";

export type BarLayout = {
	margin: { l: number; r: number; t: number; b: number };
	plotWidth: number;
	plotHeight: number;
	ticks: { y: number; label: string; axis: boolean }[];
	bars: {
		/** The bar from the baseline up, its top corners rounded. */
		path: string;
		/** The centre of the bar, where its label and tooltip hang. */
		centre: number;
		top: number;
		/** The full-height band the pointer hits. */
		band: { x: number; width: number };
	}[];
	labelled: number[];
};

/** The vertical bar chart's margins, ticks and one rounded-top path per bar. */
export function barLayout(
	values: readonly number[],
	options: {
		width: number;
		height: number;
		max: number;
		yTicks: number;
		formatY: (value: number) => string;
	},
): BarLayout {
	const { width, height } = options;
	const count = values.length;
	const nice = niceTicks(0, options.max, options.yTicks);
	const labels = nice.ticks.map(options.formatY);
	const margin = {
		l: Math.max(0, ...labels.map(textWidth)) + 10,
		r: 6,
		t: 10,
		b: 28,
	};
	const plotWidth = Math.max(20, width - margin.l - margin.r);
	const plotHeight = height - margin.t - margin.b;
	const band = plotWidth / Math.max(1, count);
	const barWidth = Math.max(2, Math.min(40, band - Math.max(2, band * 0.28)));
	const y = scaleLinear()
		.domain([0, nice.hi])
		.range([margin.t + plotHeight, margin.t]);
	const base = y(0);
	return {
		margin,
		plotWidth,
		plotHeight,
		ticks: nice.ticks.map((value, index) => ({
			y: y(value),
			label: labels[index] ?? "",
			axis: index === 0,
		})),
		bars: values.map((value, index) => {
			const x = margin.l + band * index + (band - barWidth) / 2;
			const top = y(value);
			const radius = Math.min(4, (base - top) / 2, barWidth / 2);
			return {
				path: `M${x} ${base}V${top + radius}Q${x} ${top} ${x + radius} ${top}H${x + barWidth - radius}Q${x + barWidth} ${top} ${x + barWidth} ${top + radius}V${base}Z`,
				centre: x + barWidth / 2,
				top,
				band: { x: margin.l + band * index, width: band },
			};
		}),
		labelled: labelIndexes(count, plotWidth, 56),
	};
}
