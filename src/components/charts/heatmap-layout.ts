import { clamp } from "./chart-geometry";

const dayMs = 86_400_000;
/** Vietnam is UTC+7 all year. */
const hoChiMinhOffsetMs = 7 * 3_600_000;

/**
 * The calendar day a start value means, as UTC midnight of that day. A `YYYY-MM-DD` string is
 * already a calendar day; an instant is read in Asia/Ho_Chi_Minh, so late evening in Vietnam
 * does not fall on the previous day.
 */
export function calendarDay(start: string | number | Date): number {
	if (typeof start === "string" && /^\d{4}-\d{2}-\d{2}$/.test(start)) {
		return Date.parse(`${start}T00:00:00Z`);
	}
	const local = new Date(new Date(start).getTime() + hoChiMinhOffsetMs);
	return Date.UTC(
		local.getUTCFullYear(),
		local.getUTCMonth(),
		local.getUTCDate(),
	);
}

export type HeatmapLevel = 0 | 1 | 2 | 3 | 4;

/** The fill opacity of each level; level 0 is the empty surface. */
export const heatmapOpacity = [0, 0.28, 0.5, 0.75, 1] as const;

/** Quartile thresholds over the non-zero values, so the busiest days read darkest. */
export function heatmapLevel(values: readonly number[]) {
	const positive = values.filter((value) => value > 0).sort((a, b) => a - b);
	const quantile = (p: number) =>
		positive.length
			? (positive[
					Math.min(positive.length - 1, Math.floor(p * positive.length))
				] ?? 1)
			: 1;
	const [low, mid, high] = [quantile(0.25), quantile(0.5), quantile(0.75)];
	return (value: number): HeatmapLevel =>
		value <= 0
			? 0
			: value <= low
				? 1
				: value <= mid
					? 2
					: value <= high
						? 3
						: 4;
}

export type HeatmapLayout = {
	/** Day of the week of the first value, Monday = 0. */
	offset: number;
	weeks: number;
	labelWidth: number;
	top: number;
	cell: number;
	step: number;
	width: number;
	height: number;
	/** UTC midnight of the day at `index`. */
	dayAt: (index: number) => number;
	cellAt: (index: number) => { x: number; y: number };
};

/** The week-by-weekday grid: columns are weeks starting Monday, rows are the seven weekdays. */
export function heatmapLayout(
	count: number,
	start: string | number | Date,
	width: number,
): HeatmapLayout {
	const labelWidth = 30;
	const top = 20;
	const gap = 3;
	const first = calendarDay(start);
	const offset = (new Date(first).getUTCDay() + 6) % 7;
	const weeks = Math.ceil((count + offset) / 7);
	const cell = clamp(Math.floor((width - labelWidth) / weeks) - gap, 8, 16);
	const step = cell + gap;
	return {
		offset,
		weeks,
		labelWidth,
		top,
		cell,
		step,
		width: Math.max(width, labelWidth + weeks * step),
		height: top + 7 * step,
		dayAt: (index) => first + index * dayMs,
		cellAt: (index) => {
			const position = index + offset;
			return {
				x: labelWidth + Math.floor(position / 7) * step,
				y: top + (position % 7) * step,
			};
		},
	};
}

/** Where arrow keys move: left and right by week, up and down by day, Home and End to the ends. */
export function heatmapKeyIndex(
	key: string,
	current: number,
	count: number,
): number | null {
	const delta: Record<string, number> = {
		ArrowRight: 7,
		ArrowLeft: -7,
		ArrowDown: 1,
		ArrowUp: -1,
	};
	if (key === "Home") return 0;
	if (key === "End") return count - 1;
	const step = delta[key];
	return step === undefined ? null : clamp(current + step, 0, count - 1);
}
