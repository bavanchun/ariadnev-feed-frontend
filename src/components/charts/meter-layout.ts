export type MeterTone = "neg" | "warn" | null;

/** How full the meter is, from 0 to 1; a meter without a maximum is empty. */
export function meterRatio(value: number, max: number): number {
	return max ? Math.min(1, Math.max(0, value / max)) : 0;
}

/** The warning tone from the first threshold up and the danger tone from the second. */
export function meterTone(
	ratio: number,
	thresholds: readonly [number, number],
): MeterTone {
	return ratio >= thresholds[1]
		? "neg"
		: ratio >= thresholds[0]
			? "warn"
			: null;
}
