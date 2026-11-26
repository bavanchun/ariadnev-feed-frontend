// The view models of the member screens. A screen's populated component reads one of these and
// nothing else, so the API's own shapes can arrive later without touching a component.

export type NotificationType =
	| "rank"
	| "release"
	| "digest"
	| "key"
	| "security"
	| "system";

export type NotificationItem = {
	id: string;
	type: NotificationType;
	title: string;
	body: string;
	/** Where the notification leads. */
	href: string;
	/** ISO 8601 moment it arrived. */
	at: string;
	read: boolean;
};

export type NotificationsView = { items: NotificationItem[] };

export type FeedFilterGroup = "topics" | "languages" | "sources";

/** The device-independent preferences the member keeps with the account. */
export type PreferencesExtrasView = {
	/** The feed's default filters: the values chosen in each group; none chosen means all. */
	feed: Record<FeedFilterGroup, string[]>;
	digest: {
		enabled: boolean;
		/** The address the digest goes to. */
		email: string;
		/** The chosen send time, "HH:MM". */
		time: string;
		/** The chosen time zone's id. */
		zone: string;
		times: string[];
		zones: { id: string; offset: string }[];
		/** When the next digest goes out, already written for the member's language and zone. */
		next: string;
	};
	/** Which channels each notification type uses. */
	categories: Record<NotificationType, { app: boolean; email: boolean }>;
};

export type SignInProvider = "github" | "google" | "email";

export type SignInMethod = {
	provider: SignInProvider;
	/** The linked account's name; absent while the method is not connected. */
	account?: string;
	/** ISO date the method was added. */
	since?: string;
};

export type DeviceSession = {
	id: string;
	browser: string;
	os: string;
	device: "monitor" | "smartphone";
	city: string;
	ip: string;
	/** ISO moment of the last activity. */
	lastSeenAt: string;
	current: boolean;
};

export type AccountView = {
	displayName: string;
	handle: string;
	email: string;
	methods: SignInMethod[];
	sessions: DeviceSession[];
};

/** A tracked repository as the member screens list it. */
export type RepoSummary = {
	/** `owner/name`. */
	id: string;
	language: string;
	stars: number;
	/** Stars gained over the last seven days. */
	weekGain: number;
	description: string;
	/** Cumulative stars for the last 30 days, oldest first, with the day before them: 31 points. */
	history: number[];
};

export type CollectionVisibility = "private" | "public";

export type CollectionSummary = {
	id: string;
	name: string;
	description: string;
	repoCount: number;
	/** The first repositories, shown on the card. */
	preview: string[];
	/** Stars the collection's repositories gained over the last seven days. */
	weekGain: number | null;
	visibility: CollectionVisibility;
	/** ISO 8601 moment of the last change. */
	updatedAt: string;
};

export type CollectionsView = {
	kind: "list";
	collections: CollectionSummary[];
	/** Distinct repositories across every collection. */
	repoTotal: number;
};

/** One collection with its repositories in the member's order. */
export type CollectionDetail = {
	id: string;
	name: string;
	description: string;
	visibility: CollectionVisibility;
	/** ISO 8601 moment of the last change. */
	updatedAt: string;
	/** The repositories, in order. */
	repos: RepoSummary[];
	/** The public read-only link, or null while sharing is off. */
	shareUrl: string | null;
};

/** A repository the member could add to a collection. */
export type CollectionCandidate = RepoSummary & { saved: boolean };

export type CollectionView = {
	kind: "detail";
	collection: CollectionDetail;
	candidates: CollectionCandidate[];
	/** Names of the member's other collections, for the rename check. */
	otherNames: string[];
};

export type ImportJob =
	| { phase: "connect" }
	| {
			phase: "running";
			read: number;
			total: number;
			fresh: number;
			already: number;
			skipped: number;
			page: number;
			pages: number;
			/** Seconds GitHub asked the import to wait; 0 while it reads. */
			waiting: number;
	  }
	| { phase: "error"; code: string; read: number; total: number }
	| {
			phase: "review";
			total: number;
			/** Starred repositories AriadnevFeed tracks and the member has not saved. */
			matched: RepoSummary[];
			alreadyIds: string[];
			untracked: number;
			archived: number;
			unavailable: number;
	  }
	| {
			phase: "done";
			added: number;
			perCollection: { id: string; name: string; count: number }[];
			already: number;
			skipped: number;
	  };

export type ImportStarsView = {
	kind: "import";
	/** The linked GitHub account, or null when GitHub is not connected. */
	githubAccount: string | null;
	collections: { id: string; name: string }[];
};

/** A repository the member saved. */
export type SavedItem = RepoSummary & {
	/** ISO 8601 moment it was saved. */
	savedAt: string;
};

/** A collection as the saved list offers it for adding repositories. */
export type CollectionChoice = { id: string; name: string; repoIds: string[] };

export type SavedView = {
	kind: "list";
	items: SavedItem[];
	collections: CollectionChoice[];
};

export type ApiKeyScope =
	| "read:rankings"
	| "read:repos"
	| "read:news"
	| "read:digests"
	| "read:collections";

export type ApiKey = {
	id: string;
	name: string;
	/** The key with its middle hidden; the full key is shown once, when it is made. */
	masked: string;
	scopes: ApiKeyScope[];
	status: "active" | "revoked";
	/** ISO 8601 moment the key was made or last rotated. */
	createdAt: string;
	lastUsedAt: string | null;
	/** ISO 8601 moment the key stops working, or null for a key that does not expire. */
	expiresAt: string | null;
	revokedAt: string | null;
	limitPerDay: number;
	/** Calls in the last 24 hours. */
	used24h: number;
	/** Calls per day over the last 30 days, oldest first. */
	usage30d: number[];
};

export type ApiKeysView = {
	keys: ApiKey[];
	scopes: ApiKeyScope[];
};

export type AiProviderId =
	| "anthropic"
	| "openai"
	| "gemini"
	| "openrouter"
	| "openai-compatible";

export type AiProvider = {
	id: AiProviderId;
	name: string;
	configured: boolean;
	status: "verified" | "invalid" | "checking" | "not-set";
	/** The key with its middle hidden; the key itself is never sent back. */
	keyMasked: string | null;
	model: string | null;
	/** ISO 8601 moment the key last passed or failed a check. */
	lastVerifiedAt: string | null;
	/** The member's own server, for the OpenAI-compatible provider. */
	baseUrl: string | null;
	isDefault: boolean;
	lastError: string | null;
	/** The start of a valid key for this provider, to warn about a mix-up; empty when unknown. */
	keyPrefix: string;
	/** The models the member can pick; empty when the member types the model name. */
	models: string[];
};

export type AiFeatureId = "summaries" | "explain" | "digestqa";

export type AiView = {
	providers: AiProvider[];
	/** For each feature: `default`, `off`, or the id of a provider. */
	features: Record<AiFeatureId, string>;
};

/** One line of the consent terms, with an optional detail. The text arrives already in the member's language. */
export type TermsItem = { id: string; label: string; detail?: string };

export type ConsentTerms = {
	version: string;
	purposes: TermsItem[];
	dataCollected: TermsItem[];
	notAffected: TermsItem[];
	/** The member's own choices, kept with or without consent. */
	choicesKept: TermsItem[];
	choicesNote: string;
	withoutConsent: string;
	withConsent: string;
	/** Where and how consent is withdrawn, and what a withdrawal deletes and keeps. */
	withdraw: string;
};

/** What a withdrawal deleted and kept, issued once it has finished. */
export type DeletionReceipt = {
	id: string;
	/** ISO 8601 moment the deletion finished. */
	at: string;
	version: string;
	opened: number;
	/** The purposes withdrawn, in words. */
	purposes: string[];
	/** The choices that stayed, in words. */
	kept: string[];
};

export type ConsentEvent = {
	action: "granted" | "withdrawn";
	version: string;
	/** ISO 8601 moment of the event. */
	at: string;
	/** The purposes the event covered, in words, or null when no record of them exists. */
	purposes: string[] | null;
	receipt: DeletionReceipt | null;
};

export type PrivacyView = {
	handle: string;
	/** The terms in force. */
	terms: ConsentTerms;
	consent: { granted: boolean; version: string; at: string };
	/** Oldest first. */
	history: ConsentEvent[];
	/** Stories and repositories opened and recorded while consent was on. */
	openedRecorded: number;
	/** What the account holds for each of the member's own choices, by the id in the terms. */
	choiceSummaries: Record<string, string>;
	/** What deleting the account removes. */
	holdings: {
		saved: number;
		collections: number;
		activeKeys: number;
		aiKeys: number;
	};
};

declare module "#/app/feature-sources" {
	interface FeatureViews {
		notifications: NotificationsView;
		collections: CollectionsView | CollectionView;
		savedItems: SavedView | ImportStarsView;
		apiKeys: ApiKeysView;
		aiKeys: AiView;
	}
}
