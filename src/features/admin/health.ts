import type { MetricKey, MetricReading } from "./model";

export type Level = "ok" | "recovered" | "warn" | "fail";

/**
 * The thresholds of the pipeline readings. A "low" reading is worse when it falls. The overview
 * verdict, its attention list and the ingestion screen all read levels from here, so they
 * cannot disagree.
 */
export const metricDefs = [
	{ key: "outboxLagSeconds", warn: 5, alert: 15, low: false },
	{ key: "queueDepth", warn: 500, alert: 1500, low: false },
	{ key: "consumerRate", warn: 25, alert: 12, low: true },
	{ key: "errorRatePercent", warn: 1, alert: 3, low: false },
] as const satisfies readonly {
	key: MetricKey;
	warn: number;
	alert: number;
	low: boolean;
}[];

export type MetricDef = (typeof metricDefs)[number];

export function metricLevel(
	def: MetricDef,
	value: number,
): "ok" | "warn" | "fail" {
	if (def.low) {
		return value <= def.alert ? "fail" : value <= def.warn ? "warn" : "ok";
	}
	return value >= def.alert ? "fail" : value >= def.warn ? "warn" : "ok";
}

const rank: Record<Level, number> = { ok: 0, recovered: 0, warn: 1, fail: 2 };

/** The worst of some levels; "recovered" outranks "ok" only. */
export function worstLevel(levels: Level[]): Level {
	let worst: Level = "ok";
	for (const level of levels) {
		if (
			rank[level] > rank[worst] ||
			(level === "recovered" && worst === "ok")
		) {
			worst = level;
		}
	}
	return worst;
}

/** One reading: its value now, its level now, and the worst point of the last 24 hours. */
export type MetricState = {
	def: MetricDef;
	value: number;
	series: number[];
	level: Level;
	peak: number;
	/** -1 when the series is empty. */
	peakIndex: number;
};

export function metricState(reading: MetricReading): MetricState {
	const def = metricDefs.find((d) => d.key === reading.key) as MetricDef;
	const { series, value } = reading;
	let peakIndex = -1;
	series.forEach((x, i) => {
		const best = peakIndex < 0 ? undefined : series[peakIndex];
		if (best === undefined || (def.low ? x < best : x > best)) peakIndex = i;
	});
	const peak = peakIndex >= 0 ? (series[peakIndex] as number) : value;
	const now = metricLevel(def, value);
	const peakLevel = peakIndex >= 0 ? metricLevel(def, peak) : "ok";
	return {
		def,
		value,
		series,
		level: now === "ok" && peakLevel !== "ok" ? "recovered" : now,
		peak,
		peakIndex,
	};
}
