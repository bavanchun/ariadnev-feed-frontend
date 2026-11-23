import { scaleLinear } from "d3-scale";
import { area, line } from "d3-shape";

export type SparklineLayout = {
	line: string;
	fill: string;
	end: { x: number; y: number };
};

/** The line, its fill down to the bottom edge and the end dot of a sparkline on a fixed box. */
export function sparklineLayout(
	values: readonly number[],
	width: number,
	height: number,
): SparklineLayout {
	const pad = 2;
	const data = values.length ? values : [0, 0];
	const min = Math.min(...data);
	const max = Math.max(...data);
	const span = max - min || 1;
	const x = scaleLinear()
		.domain([0, Math.max(1, data.length - 1)])
		.range([pad, width - pad]);
	const y = scaleLinear()
		.domain([min, min + span])
		.range([height - pad, pad]);
	const stroke = line<number>()
		.x((_, index) => x(index))
		.y((value) => y(value))
		.digits(1);
	const fill = area<number>()
		.x((_, index) => x(index))
		.y0(height)
		.y1((value) => y(value))
		.digits(1);
	const last = data[data.length - 1] ?? 0;
	return {
		line: stroke(data) ?? "",
		fill: fill(data) ?? "",
		end: { x: x(data.length - 1), y: y(last) },
	};
}
