/**
 * What the `admin` feature's sources return, one view per screen. A view holds facts only
 * (counts, times, readings); the screens turn them into words with the message catalogues.
 * Every time is an ISO 8601 string, and `now` is the moment the facts were read, so a screen
 * words "5 minutes ago" against it and the server render and the browser agree.
 */

export type MetricKey =
	| "outboxLagSeconds"
	| "queueDepth"
	| "consumerRate"
	| "errorRatePercent";

/** One pipeline reading with its last 24 hourly points. */
export type MetricReading = {
	key: MetricKey;
	/** The reading now. */
	value: number;
	/** The last 24 hourly points, oldest first. */
	series: number[];
};

export type AdminActor = {
	id: string;
	name: string;
	initials: string;
};

export type AuditEntryView = {
	id: string;
	at: string;
	/** Null when the system acted. */
	actor: AdminActor | null;
	/** `source.approve`, `item.hide` and the like. */
	action: string;
	target: string;
	result: "success" | "denied" | "failure";
};

export type OverviewView = {
	kind: "overview";
	now: string;
	sources: {
		/** How many sources are fetching (approved or failing). */
		fetching: number;
		failing: {
			name: string;
			error: string;
			failures: number;
			lastFetch: string | null;
			lastAttempt: string | null;
		}[];
		pending: { name: string }[];
	};
	jobs: { total: number; degraded: { name: string }[] };
	deadLetters: { count: number; oldest: string | null };
	metrics: MetricReading[];
	/** The hour of each point in the series. */
	hours: string[];
	incident: { hourIndex: number; summary: string } | null;
	moderation: {
		open: number;
		flagged: number;
		proposals: number;
		oldestFlaggedAt: string | null;
	};
	digest: {
		day: string;
		status: "draft" | "scheduled" | "published";
		stories: number;
	};
	keys: { name: string; usedShare: number }[];
	coverage: { done: number; total: number };
	users: { admins: number; suspended: number };
	recent: AuditEntryView[];
};

export type SourceStatus = "approved" | "pending" | "failing" | "disabled";

/** The topics a source or an item is filed under; a topic is neutral in the admin area. */
export type TopicKey =
	| "ai"
	| "database"
	| "dotnet"
	| "frontend"
	| "infra"
	| "security"
	| "tooling";

export type SourceRowView = {
	id: string;
	name: string;
	url: string;
	lang: "vi" | "en";
	status: SourceStatus;
	topic: TopicKey;
	/** The last try, successful or not; null when the source was never fetched. */
	lastAttempt: string | null;
	/** The last successful fetch; null when there has been none. */
	lastSuccess: string | null;
	itemsPerDay: number;
	/** Failures in a row; 0 for a healthy source. */
	failures: number;
	error: string | null;
	/** The licence and terms note; empty when none is recorded. */
	licence: string;
	/** Who proposed a pending source, by name. */
	proposedBy: string | null;
	/** Why a failing source fails; null for any other source. */
	failure: {
		firstFailedAt: string | null;
		nextRetryAt: string | null;
		/** The start of the last response. */
		response: string | null;
	} | null;
};

export type SourcesView = {
	kind: "sources";
	now: string;
	sources: SourceRowView[];
	/** Platforms that stay off until their owners give written permission. */
	restricted: string[];
};

export type ModerationKind = "news" | "source" | "repo";
export type ModerationState = "open" | "approved" | "hidden" | "pinned";
export type ModerationReason =
	| "duplicate"
	| "spam"
	| "off-topic"
	| "paywalled"
	| "broken-link"
	| "licence"
	| "star-anomaly"
	| "new-source"
	| "other";

/** The feed item a flagged duplicate repeats. */
export type OriginalItemView = {
	title: string;
	lang: "vi" | "en";
	/** The kind of source, which decides the dot's colour. */
	sourceKind: string;
	/** The name of the source or feed, in the visitor's language. */
	origin: string;
	at: string;
	excerpt: string | null;
	href: string;
};

export type ModerationItemView = {
	id: string;
	kind: ModerationKind;
	state: ModerationState;
	reason: ModerationReason;
	/** The reason a hidden item was hidden for; the flag's own reason while it is open. */
	hideReason: ModerationReason;
	lang: "vi" | "en";
	/** The kind of source, which decides the dot's colour. */
	sourceKind: string;
	/** The name of the source, in the visitor's language. */
	origin: string;
	/** Null when the system flagged it. */
	flaggedBy: string | null;
	flaggedAt: string;
	resolvedAt: string | null;
	title: string;
	excerpt: string;
	original: OriginalItemView | null;
};

export type ModerationView = {
	kind: "moderation";
	now: string;
	items: ModerationItemView[];
};

export type UserRole = "member" | "admin";

export type UserRowView = {
	id: string;
	name: string;
	handle: string;
	email: string;
	role: UserRole;
	provider: "github" | "google" | "email";
	/** The day the account was made, `YYYY-MM-DD`. */
	joined: string;
	status: "active" | "suspended";
	lastSeen: string;
	initials: string;
	keys: { total: number; active: number };
	/** The latest audit events that name this user as target or actor. */
	history: AuditEntryView[];
};

export type UsersView = {
	kind: "users";
	now: string;
	/** The signed-in admin, who cannot demote or suspend themselves. */
	meId: string;
	users: UserRowView[];
};

export type DigestStoryView = {
	id: string;
	title: string;
	lang: "vi" | "en";
	/** The feed or source the story comes from, by name. */
	origin: string;
	/** Pinned from the moderation queue. */
	pinned: boolean;
};

export type PastDigestView = {
	/** `YYYY-MM-DD`. */
	date: string;
	headline: string;
	/** The language of the headline when it is one story's own title; null when it is written for the visitor. */
	headlineLang: "vi" | "en" | null;
	stories: number;
	repos: number;
	releases: number;
};

export type DigestsView = {
	kind: "digests";
	now: string;
	/** Set when today's issue already went out. */
	publishedToday: { day: string; at: string } | null;
	issue: {
		/** `YYYY-MM-DD` of the issue being edited. */
		day: string;
		status: "draft" | "scheduled" | "published";
		/** `HH:MM`, Vietnam time. */
		time: string;
		scheduledAt: string | null;
		publishedAt: string | null;
		stories: DigestStoryView[];
		note: { vi: string; en: string };
	};
	/** Feed stories that can still be added to the issue. */
	available: DigestStoryView[];
	past: PastDigestView[];
};

export type IngestionJobView = {
	id: string;
	name: string;
	status: "ok" | "degraded";
	lastRun: string;
	durationSec: number;
	processed: number;
};

export type DeadLetterView = {
	id: string;
	msgId: string;
	type: string;
	source: string;
	error: string;
	attempts: number;
	firstFailed: string;
};

export type IngestionView = {
	kind: "ingestion";
	now: string;
	hours: string[];
	metrics: MetricReading[];
	incident: { hourIndex: number; summary: string } | null;
	/** RSS sources that fail, for the note on the RSS job. */
	failingSources: number;
	jobs: IngestionJobView[];
	deadLetters: DeadLetterView[];
};

export type ApiKeyView = {
	id: string;
	name: string;
	/** The masked value; the full key is never sent. */
	masked: string;
	/** Null when no person owns the key. */
	owner: AdminActor | null;
	status: "active" | "blocked" | "revoked";
	limitPerDay: number;
	used24h: number;
	/** Requests per day over the last 30 days, oldest first. */
	usage30d: number[];
};

export type ApiView = {
	kind: "api";
	now: string;
	keys: ApiKeyView[];
	/** The busiest endpoints in the last 24 hours. */
	endpoints: { path: string; calls24h: number }[];
};

export type AuditDetailView = AuditEntryView & {
	ip: string;
	reason: string | null;
	/** The fields as they were and as they became; null when the action changed no data. */
	before: Record<string, unknown> | null;
	after: Record<string, unknown> | null;
};

export type AuditView = {
	kind: "audit";
	now: string;
	entries: AuditDetailView[];
	/** The event a link points at, as its target (for example a user), or null. */
	target: string | null;
};

export type AdminView =
	| OverviewView
	| SourcesView
	| ModerationView
	| UsersView
	| DigestsView
	| IngestionView
	| ApiView
	| AuditView;

declare module "#/app/feature-sources" {
	interface FeatureViews {
		admin: AdminView;
	}
}
