// Shared measuring helpers of the charts: tick values, label widths and which x labels fit.
// All of it is pure, so the unit tests can pin the numbers the drawn charts depend on.

export type Ticks = { ticks: number[]; lo: number; hi: number };

/** Round tick values that cover `min` to `max` in about `count` steps (1, 2, 2.5, 5, 10 times a power of ten). */
export function niceTicks(min: number, max: number, count: number): Ticks {
	let low = min;
	let high = max;
	if (!Number.isFinite(low) || !Number.isFinite(high)) {
		low = 0;
		high = 1;
	}
	if (low === high) high = low + 1;
	const raw = (high - low) / Math.max(1, count);
	const magnitude = 10 ** Math.floor(Math.log10(raw));
	const normal = raw / magnitude;
	const factor =
		normal <= 1
			? 1
			: normal <= 2
				? 2
				: normal <= 2.5
					? 2.5
					: normal <= 5
						? 5
						: 10;
	const step = factor * magnitude;
	const lo = Math.floor(low / step) * step;
	const hi = Math.ceil(high / step) * step;
	const ticks: number[] = [];
	for (let value = lo; value <= hi + step * 0.5; value += step) {
		ticks.push(Number(value.toFixed(10)));
	}
	return { ticks, lo, hi };
}

/** The width one label takes on the axis, as the design estimates it: 7 px a character. */
export function textWidth(text: string): number {
	return text.length * 7;
}

export const clamp = (value: number, low: number, high: number): number =>
	Math.min(high, Math.max(low, value));

/** Which of `count` x positions get a label so that labels are at least `minGap` px apart. */
export function labelIndexes(
	count: number,
	plotWidth: number,
	minGap: number,
): number[] {
	const maxLabels = Math.max(2, Math.floor(plotWidth / minGap));
	const step = Math.max(1, Math.ceil((count - 1) / (maxLabels - 1)));
	const indexes: number[] = [];
	for (let index = 0; index < count; index += step) indexes.push(index);
	const last = indexes[indexes.length - 1] ?? 0;
	if (last !== count - 1) {
		if (count - 1 - last < step * 0.7) indexes.pop();
		indexes.push(count - 1);
	}
	return indexes;
}

/** The index of the point nearest to `pixel` on a plot that spans `width` px from `left`. */
export function nearestIndex(
	pixel: number,
	left: number,
	width: number,
	count: number,
): number {
	if (count <= 1) return 0;
	return clamp(
		Math.round(((pixel - left) / width) * (count - 1)),
		0,
		count - 1,
	);
}

/** Where a tooltip of `tipWidth` goes beside a point at `x`: right of it, or left near the edge. */
export function tipLeft(
	x: number,
	tipWidth: number,
	plotWidth: number,
): number {
	let left = x + 14;
	if (left + tipWidth > plotWidth) left = x - 14 - tipWidth;
	return Math.max(0, left);
}

/** Where a tooltip centred above a point goes, kept inside the plot. */
export function tipCentred(
	x: number,
	tipWidth: number,
	plotWidth: number,
): number {
	return clamp(x - tipWidth / 2, 0, Math.max(0, plotWidth - tipWidth));
}
