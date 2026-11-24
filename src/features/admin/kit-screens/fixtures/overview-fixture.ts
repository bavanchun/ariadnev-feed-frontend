import { getLocale } from "#/i18n/paraglide/runtime.js";
import type { AdminActor, AuditEntryView, OverviewView } from "../../model";
import {
	type Localised,
	sampleAudit,
	sampleDeadLetters,
	sampleIngestion,
	sampleKeys,
	sampleModeration,
	sampleNow,
	sampleSources,
	sampleUsers,
} from "./admin-sample";

const nowMs = Date.parse(sampleNow);

/** The sample time `minutes` before the sample's now, as an ISO string. */
export const minutesAgo = (minutes: number) =>
	new Date(nowMs - minutes * 60000).toISOString();

/** The words of the visitor's language from a sample that carries both. */
export const loc = (text: Localised) =>
	text[getLocale() === "vi" ? "vi" : "en"];

export const actorOf = (id: string): AdminActor | null => {
	const user = sampleUsers.find((u) => u.id === id);
	return user
		? { id: user.id, name: user.name, initials: user.initials }
		: null;
};

export const auditView = (): AuditEntryView[] =>
	sampleAudit.map((e) => ({
		id: e.id,
		at: e.at,
		actor: actorOf(e.actorId),
		action: e.action,
		target: e.target,
		result: e.result,
	}));

/** The overview of the sample pipeline: two failing sources, one degraded job, five dead letters. */
export function overviewFixture(): OverviewView {
	const failing = sampleSources
		.filter((s) => s.status === "failing")
		.map((s) => ({
			name: s.name,
			error: s.lastError ?? "",
			failures: s.failures,
			lastFetch: s.lastFetch,
			// The sample's two failing sources were last tried 7 and 18 minutes ago.
			lastAttempt: minutesAgo(s.id === "src-gocdotnet" ? 7 : 18),
		}));
	const flagged = sampleModeration.filter((m) => m.status === "flagged");
	const hot = sampleKeys.filter(
		(k) => k.status === "active" && k.used24h / k.limitPerDay >= 0.9,
	);
	const series = (
		key:
			| "outboxLagSeconds"
			| "queueDepth"
			| "consumerRate"
			| "errorRatePercent",
	) => sampleIngestion[key];
	return {
		kind: "overview",
		now: sampleNow,
		sources: {
			fetching: sampleSources.filter(
				(s) => s.status === "approved" || s.status === "failing",
			).length,
			failing,
			pending: sampleSources
				.filter((s) => s.status === "pending")
				.map((s) => ({ name: s.name })),
		},
		jobs: {
			total: sampleIngestion.jobs.length,
			degraded: sampleIngestion.jobs
				.filter((j) => j.status !== "ok")
				.map((j) => ({ name: loc(j.name) })),
		},
		deadLetters: {
			count: sampleDeadLetters.length,
			oldest: minutesAgo(Math.max(...sampleDeadLetters.map((d) => d.firstMin))),
		},
		metrics: (
			[
				"outboxLagSeconds",
				"queueDepth",
				"consumerRate",
				"errorRatePercent",
			] as const
		).map((key) => ({
			key,
			value: sampleIngestion.current[key],
			series: series(key),
		})),
		hours: sampleIngestion.hours,
		incident: {
			hourIndex: sampleIngestion.incident.hourIndex,
			summary: loc(sampleIngestion.incident.summary),
		},
		moderation: {
			open: sampleModeration.length,
			flagged: flagged.length,
			proposals: sampleModeration.filter((m) => m.kind === "source").length,
			oldestFlaggedAt:
				sampleModeration.map((m) => m.flaggedAt).sort()[0] ?? null,
		},
		digest: { day: "2026-11-24", status: "draft", stories: 8 },
		keys: hot.map((k) => ({
			name: k.name,
			usedShare: k.used24h / k.limitPerDay,
		})),
		coverage: {
			done: sampleIngestion.current.snapshotsToday,
			total: sampleIngestion.current.reposTracked,
		},
		users: {
			admins: sampleUsers.filter((u) => u.role === "admin").length,
			suspended: sampleUsers.filter((u) => u.status === "suspended").length,
		},
		recent: auditView().slice(0, 6),
	};
}
