/**
 * Every product feature that depends on the API, and the relation in the root resource that
 * turns it on. Availability follows the links the API advertises, never a flag.
 */
export type FeatureDefinition = {
	/** The link relation in `GET /v1` that must be present. */
	relation: string;
	/** True for relations the backend is expected to use but has not published yet. */
	expectedName: boolean;
};

const defined = (relation: string): FeatureDefinition => ({
	relation,
	expectedName: false,
});
const expected = (relation: string): FeatureDefinition => ({
	relation,
	expectedName: true,
});

export const FEATURES = {
	feed: defined("feedItems"),
	me: defined("me"),
	// Also needs OIDC_ISSUER, OIDC_CLIENT_ID and an answering discovery document.
	signIn: defined("openidConfiguration"),
	rankings: expected("rankings"),
	repositories: expected("repositories"),
	digests: expected("digests"),
	search: expected("search"),
	collections: expected("collections"),
	savedItems: expected("savedItems"),
	notifications: expected("notifications"),
	apiKeys: expected("apiKeys"),
	aiKeys: expected("aiKeys"),
	admin: expected("adminUsers"),
	homeLayout: expected("homeLayout"),
	liveUpdates: expected("liveUpdates"),
} as const satisfies Record<string, FeatureDefinition>;

export type Feature = keyof typeof FEATURES;

export const FEATURE_NAMES = Object.keys(FEATURES) as Feature[];
