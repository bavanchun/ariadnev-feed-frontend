import type { IngestionView } from "../../model";
import {
	sampleDeadLetters,
	sampleIngestion,
	sampleNow,
	sampleSources,
} from "./admin-sample";
import { loc, minutesAgo } from "./overview-fixture";

/** The sample pipeline: one incident 24 hours back, one degraded job, five dead letters. */
export function ingestionFixture(): IngestionView {
	const keys = [
		"outboxLagSeconds",
		"queueDepth",
		"consumerRate",
		"errorRatePercent",
	] as const;
	return {
		kind: "ingestion",
		now: sampleNow,
		hours: sampleIngestion.hours,
		metrics: keys.map((key) => ({
			key,
			value: sampleIngestion.current[key],
			series: sampleIngestion[key],
		})),
		incident: {
			hourIndex: sampleIngestion.incident.hourIndex,
			summary: loc(sampleIngestion.incident.summary),
		},
		failingSources: sampleSources.filter((s) => s.status === "failing").length,
		jobs: sampleIngestion.jobs.map((j) => ({
			id: j.id,
			name: loc(j.name),
			status: j.status as "ok" | "degraded",
			lastRun: j.lastRun,
			durationSec: j.durationSec,
			processed: j.processed,
		})),
		deadLetters: sampleDeadLetters.map((d) => ({
			id: d.id,
			msgId: d.msgId,
			type: d.type,
			source: d.source,
			error: d.error,
			attempts: d.attempts,
			firstFailed: minutesAgo(d.firstMin),
		})),
	};
}
