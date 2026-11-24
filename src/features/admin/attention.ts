import { m } from "#/i18n/paraglide/messages.js";
import { getLocale } from "#/i18n/paraglide/runtime.js";
import { date, number, percent, relative } from "#/lib/format";
import { count } from "./admin-parts";
import { type Level, metricState } from "./health";
import type { MetricKey, OverviewView } from "./model";

export type Severity = "fail" | "warn" | "info";

/** Where an attention item's button goes. */
export type AttentionLink = { href: string; label: string };

export type AttentionItem = {
	key: string;
	severity: Severity;
	title: string;
	detail: string | null;
	meta: string | null;
	action: AttentionLink;
};

const severityRank: Record<Severity, number> = { fail: 0, warn: 1, info: 2 };

/** A moderation backlog older than this many hours turns from a decision into a warning. */
export const reviewTargetHours = 24;

/** A relative time that sits mid-sentence: its first letter is lower-case in Vietnamese. */
export function relMid(iso: string, now: string): string {
	const text = relative(iso, { now });
	return getLocale() === "vi"
		? text.charAt(0).toLocaleLowerCase("vi") + text.slice(1)
		: text;
}

/** The failing sources' last good fetch and last attempt, as words; null parts are left out. */
export function failingTimes(view: OverviewView): string[] {
	const failing = view.sources.failing;
	const lastOk = failing
		.map((s) => s.lastFetch)
		.filter((x): x is string => x !== null)
		.sort()[0];
	const lastTry = failing
		.map((s) => s.lastAttempt)
		.filter((x): x is string => x !== null)
		.sort()
		.pop();
	const parts: string[] = [];
	if (lastOk)
		parts.push(m.admin_attn_last_ok({ time: relMid(lastOk, view.now) }));
	if (lastTry)
		parts.push(m.admin_attn_last_try({ time: relMid(lastTry, view.now) }));
	return parts;
}

export const metricName: Record<MetricKey, () => string> = {
	outboxLagSeconds: m.admin_metric_outbox_lag_seconds,
	queueDepth: m.admin_metric_queue_depth,
	consumerRate: m.admin_metric_consumer_rate,
	errorRatePercent: m.admin_metric_error_rate_percent,
};

/** One reading in words and units. */
export function metricValue(key: MetricKey, value: number): string {
	if (key === "outboxLagSeconds") {
		return number(value, {
			style: "unit",
			unit: "second",
			unitDisplay: "short",
			maximumFractionDigits: 1,
		});
	}
	if (key === "errorRatePercent") return percent(value, { digits: 2 });
	if (key === "consumerRate") {
		return m.admin_metric_rate_value({
			n: number(value, { maximumFractionDigits: 1 }),
		});
	}
	return number(Math.round(value));
}

export const levelLabel: Record<Level, () => string> = {
	ok: m.admin_level_ok,
	recovered: m.admin_level_recovered,
	warn: m.admin_level_warn,
	fail: m.admin_level_fail,
};

export function incidentTime(view: {
	incident: { hourIndex: number } | null;
	hours: string[];
}): string {
	const hour = view.incident ? view.hours[view.incident.hourIndex] : undefined;
	return hour ? date(hour, "time") : "";
}

/**
 * Every health check that is not ok becomes an attention item with the same severity, so the
 * verdict, the attention list and the health panel always agree. The most serious come first.
 */
export function attentionItems(view: OverviewView): AttentionItem[] {
	const { now } = view;
	const items: AttentionItem[] = [];
	const failing = view.sources.failing;
	if (failing.length) {
		items.push({
			key: "failing",
			severity: "fail",
			title: count(
				failing.length,
				m.admin_attn_failing_title_one,
				m.admin_attn_failing_title_other,
			),
			detail: failing
				.map((s) =>
					m.admin_attn_failing_item({
						name: s.name,
						error: s.error,
						n: number(s.failures),
					}),
				)
				.join(" · "),
			meta: failingTimes(view).join(" · ") || null,
			action: {
				label: m.admin_attn_failing_action(),
				href: "/admin/sources?status=failing",
			},
		});
	}
	if (view.jobs.degraded.length) {
		const bad = view.jobs.degraded.length;
		items.push({
			key: "jobs",
			severity: "warn",
			title: count(
				bad,
				m.admin_attn_jobs_title_one,
				m.admin_attn_jobs_title_other,
			),
			detail: view.jobs.degraded.map((j) => j.name).join(", "),
			meta: m.admin_attn_jobs_meta({
				ok: number(view.jobs.total - bad),
				n: number(view.jobs.total),
			}),
			action: { label: m.admin_attn_metric_action(), href: "/admin/ingestion" },
		});
	}
	const states = view.metrics.map(metricState);
	for (const x of states) {
		if (x.level !== "warn" && x.level !== "fail") continue;
		const key = x.def.key;
		items.push({
			key: `metric-${key}-${x.level}`,
			severity: x.level,
			title: m.admin_attn_metric_title({
				metric: metricName[key](),
				value: metricValue(key, x.value),
			}),
			detail: m.admin_attn_metric_detail({
				threshold: metricValue(
					key,
					x.level === "fail" ? x.def.alert : x.def.warn,
				),
			}),
			meta: m.admin_attn_live_now(),
			action: { label: m.admin_attn_metric_action(), href: "/admin/ingestion" },
		});
	}
	if (view.deadLetters.count) {
		items.push({
			key: "dead",
			severity: "warn",
			title: count(
				view.deadLetters.count,
				m.admin_attn_dead_title_one,
				m.admin_attn_dead_title_other,
			),
			detail: m.admin_attn_dead_detail(),
			meta: view.deadLetters.oldest
				? m.admin_attn_dead_oldest({
						time: relMid(view.deadLetters.oldest, now),
					})
				: null,
			action: {
				label: m.admin_attn_dead_action(),
				href: "/admin/ingestion?focus=dead-letters",
			},
		});
	}
	const recovered = states.filter((x) => x.level === "recovered");
	if (recovered.length) {
		items.push({
			key: "recovered",
			severity: "info",
			title: m.admin_ing_incident_title({ time: incidentTime(view) }),
			detail: view.incident?.summary ?? null,
			meta: count(
				recovered.length,
				m.admin_attn_recovered_meta_one,
				m.admin_attn_recovered_meta_other,
			),
			action: { label: m.admin_attn_spike_action(), href: "/admin/ingestion" },
		});
	}
	const mod = view.moderation;
	if (mod.open && mod.oldestFlaggedAt) {
		const ageMinutes = Math.max(
			0,
			Math.round(
				(new Date(now).getTime() - new Date(mod.oldestFlaggedAt).getTime()) /
					60000,
			),
		);
		const late = ageMinutes > reviewTargetHours * 60;
		const vars = {
			time: relMid(mod.oldestFlaggedAt, now),
			hours: number(reviewTargetHours),
		};
		items.push({
			key: "moderation",
			severity: late ? "warn" : "info",
			title: count(
				mod.open,
				m.admin_attn_mod_title_one,
				m.admin_attn_mod_title_other,
			),
			detail: m.admin_attn_mod_detail({
				flagged: mod.flagged,
				proposals: mod.proposals,
			}),
			meta: late
				? m.admin_attn_mod_oldest_late(vars)
				: m.admin_attn_mod_oldest(vars),
			action: { label: m.admin_attn_mod_action(), href: "/admin/moderation" },
		});
	}
	if (view.sources.pending.length) {
		items.push({
			key: "pending",
			severity: "info",
			title: count(
				view.sources.pending.length,
				m.admin_attn_pending_title_one,
				m.admin_attn_pending_title_other,
			),
			detail: view.sources.pending.map((s) => s.name).join(", "),
			meta: null,
			action: {
				label: m.admin_attn_pending_action(),
				href: "/admin/sources?status=pending",
			},
		});
	}
	if (view.digest.status === "draft") {
		items.push({
			key: "digest",
			severity: "info",
			title: m.admin_attn_digest_title({
				date: date(`${view.digest.day}T12:00:00+07:00`, "day"),
			}),
			detail: count(
				view.digest.stories,
				m.admin_attn_digest_detail_one,
				m.admin_attn_digest_detail_other,
			),
			meta: null,
			action: { label: m.admin_attn_digest_action(), href: "/admin/digests" },
		});
	}
	if (view.keys.length) {
		items.push({
			key: "keys",
			severity: "info",
			title: count(
				view.keys.length,
				m.admin_attn_keys_title_one,
				m.admin_attn_keys_title_other,
			),
			detail: view.keys
				.map((k) =>
					m.admin_attn_keys_item({
						name: k.name,
						pct: percent(k.usedShare * 100, { digits: 0 }),
					}),
				)
				.join(" · "),
			meta: null,
			action: { label: m.admin_attn_keys_action(), href: "/admin/api" },
		});
	}
	// Array.sort is stable, so items of one severity keep the order above.
	return items.sort(
		(a, b) => severityRank[a.severity] - severityRank[b.severity],
	);
}

/** The sentence under the page title that sums the list up. */
export function attentionSummary(items: AttentionItem[]): string {
	const counts = { fail: 0, warn: 0, info: 0 };
	for (const item of items) counts[item.severity]++;
	if (counts.fail) {
		return count(
			counts.fail,
			m.admin_ov_lead_fail_one,
			m.admin_ov_lead_fail_other,
		);
	}
	if (counts.warn) {
		return count(
			counts.warn,
			m.admin_ov_lead_warn_one,
			m.admin_ov_lead_warn_other,
		);
	}
	if (counts.info) {
		return count(
			counts.info,
			m.admin_ov_lead_info_one,
			m.admin_ov_lead_info_other,
		);
	}
	return m.admin_ov_lead_clear();
}
