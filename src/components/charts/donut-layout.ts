export type DonutSegment = {
	/** The visible arc length, shortened by the gap between segments. */
	length: number;
	circumference: number;
	/** The offset that puts the arc where the previous ones end. */
	offset: number;
	share: number;
};

/** One ring: a stroke-dash arc per value, a 2 px gap between arcs when there are several. */
export function donutLayout(
	values: readonly number[],
	size: number,
	thickness: number,
) {
	const total = values.reduce((sum, value) => sum + value, 0) || 1;
	const radius = (size - thickness) / 2;
	const circumference = 2 * Math.PI * radius;
	const gap = values.length > 1 ? 2 : 0;
	let travelled = 0;
	const segments: DonutSegment[] = values.map((value) => {
		const arc = (value / total) * circumference;
		const segment = {
			length: Math.max(0, arc - gap),
			circumference,
			offset: -travelled,
			share: (value / total) * 100,
		};
		travelled += arc;
		return segment;
	});
	return { total, radius, circumference, segments };
}
