import { m } from "#/i18n/paraglide/messages.js";
import { EmptyState, type StateSize } from "./empty-state";

/**
 * The features whose API does not exist yet. Each key has a name and one sentence about what
 * the screen will do, in `ui-display` messages. A screen picks its key; adding a feature
 * means adding its two messages here.
 */
const features = {
	saved: {
		name: m.ui_display_unavailable_saved_name,
		does: m.ui_display_unavailable_saved_does,
	},
	collections: {
		name: m.ui_display_unavailable_collections_name,
		does: m.ui_display_unavailable_collections_does,
	},
	digests: {
		name: m.ui_display_unavailable_digests_name,
		does: m.ui_display_unavailable_digests_does,
	},
	notifications: {
		name: m.ui_display_unavailable_notifications_name,
		does: m.ui_display_unavailable_notifications_does,
	},
	apiKeys: {
		name: m.ui_display_unavailable_api_keys_name,
		does: m.ui_display_unavailable_api_keys_does,
	},
	rankings: {
		name: m.ui_display_unavailable_rankings_name,
		does: m.ui_display_unavailable_rankings_does,
	},
	repository: {
		name: m.ui_display_unavailable_repository_name,
		does: m.ui_display_unavailable_repository_does,
	},
	compare: {
		name: m.ui_display_unavailable_compare_name,
		does: m.ui_display_unavailable_compare_does,
	},
	feed: {
		name: m.ui_display_unavailable_feed_name,
		does: m.ui_display_unavailable_feed_does,
	},
	search: {
		name: m.ui_display_unavailable_search_name,
		does: m.ui_display_unavailable_search_does,
	},
	tilePulse: {
		name: m.ui_display_unavailable_tile_pulse_name,
		does: m.ui_display_unavailable_tile_pulse_does,
	},
	tileTopRepos: {
		name: m.ui_display_unavailable_tile_top_repos_name,
		does: m.ui_display_unavailable_tile_top_repos_does,
	},
	tileRising: {
		name: m.ui_display_unavailable_tile_rising_name,
		does: m.ui_display_unavailable_tile_rising_does,
	},
	tileLatestNews: {
		name: m.ui_display_unavailable_tile_latest_news_name,
		does: m.ui_display_unavailable_tile_latest_news_does,
	},
	tileReleases: {
		name: m.ui_display_unavailable_tile_releases_name,
		does: m.ui_display_unavailable_tile_releases_does,
	},
	tileLanguages: {
		name: m.ui_display_unavailable_tile_languages_name,
		does: m.ui_display_unavailable_tile_languages_does,
	},
	tileDigest: {
		name: m.ui_display_unavailable_tile_digest_name,
		does: m.ui_display_unavailable_tile_digest_does,
	},
	tileVietnamese: {
		name: m.ui_display_unavailable_tile_vietnamese_name,
		does: m.ui_display_unavailable_tile_vietnamese_does,
	},
	tileSavedRepos: {
		name: m.ui_display_unavailable_tile_saved_repos_name,
		does: m.ui_display_unavailable_tile_saved_repos_does,
	},
	tileLive: {
		name: m.ui_display_unavailable_tile_live_name,
		does: m.ui_display_unavailable_tile_live_does,
	},
	importStars: {
		name: m.ui_display_unavailable_import_stars_name,
		does: m.ui_display_unavailable_import_stars_does,
	},
	aiKeys: {
		name: m.ui_display_unavailable_ai_keys_name,
		does: m.ui_display_unavailable_ai_keys_does,
	},
	privacy: {
		name: m.ui_display_unavailable_privacy_name,
		does: m.ui_display_unavailable_privacy_does,
	},
	profile: {
		name: m.ui_display_unavailable_profile_name,
		does: m.ui_display_unavailable_profile_does,
	},
	adminOverview: {
		name: m.ui_display_unavailable_admin_overview_name,
		does: m.ui_display_unavailable_admin_overview_does,
	},
	adminSources: {
		name: m.ui_display_unavailable_admin_sources_name,
		does: m.ui_display_unavailable_admin_sources_does,
	},
	adminModeration: {
		name: m.ui_display_unavailable_admin_moderation_name,
		does: m.ui_display_unavailable_admin_moderation_does,
	},
	adminUsers: {
		name: m.ui_display_unavailable_admin_users_name,
		does: m.ui_display_unavailable_admin_users_does,
	},
	adminDigests: {
		name: m.ui_display_unavailable_admin_digests_name,
		does: m.ui_display_unavailable_admin_digests_does,
	},
	adminIngestion: {
		name: m.ui_display_unavailable_admin_ingestion_name,
		does: m.ui_display_unavailable_admin_ingestion_does,
	},
	adminApi: {
		name: m.ui_display_unavailable_admin_api_name,
		does: m.ui_display_unavailable_admin_api_does,
	},
	adminAudit: {
		name: m.ui_display_unavailable_admin_audit_name,
		does: m.ui_display_unavailable_admin_audit_does,
	},
} as const;

export type UnavailableFeature = keyof typeof features;
export const unavailableFeatures = Object.keys(
	features,
) as UnavailableFeature[];

/**
 * A screen whose API is not there yet. It says what the screen will do and that it is not
 * available yet, and shows no preview, no sample content and no date. It shares the empty
 * state's layout so it is calm, not an alarm.
 */
export function UnavailableState({
	feature,
	note,
	size = "page",
}: {
	feature: UnavailableFeature;
	/** An optional extra line, such as where to look in the meantime. */
	note?: string;
	size?: StateSize;
}) {
	const copy = features[feature];
	return (
		<EmptyState
			icon="info"
			size={size}
			title={m.ui_display_unavailable_title({ feature: copy.name() })}
			text={`${copy.does()} ${m.ui_display_unavailable_status()}`}
			actions={
				note ? <span className="t-sm t-secondary">{note}</span> : undefined
			}
		/>
	);
}
