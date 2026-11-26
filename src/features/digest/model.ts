import type { FeedItemView } from "../feed/model";

/** Another edition, as a link: its day and the headline it ran. */
export type DigestLinkView = { date: string; headline: string };

export type DigestRepoView = {
	/** `owner/name`. */
	id: string;
	/** Net stars gained over the seven days up to the edition's snapshot. */
	weekGain: number;
	description: string;
};

export type DigestReleaseView = {
	repoId: string;
	version: string;
	title: string;
	language: string;
};

/**
 * One day's digest, as the reader draws it. `lead`, `stories` and `releases` may be empty; the
 * snapshot is the daily star count the repository section quotes (ISO 8601).
 */
export type DigestEditionView = {
	/** `YYYY-MM-DD`. */
	date: string;
	headline: string;
	counts: { stories: number; repos: number; releases: number };
	snapshotAt: string;
	lead: FeedItemView | null;
	repos: DigestRepoView[];
	stories: FeedItemView[];
	releases: DigestReleaseView[];
	older: DigestLinkView | null;
	newer: DigestLinkView | null;
	/** Every edition, newest first. */
	archive: DigestLinkView[];
};

declare module "#/app/feature-sources" {
	interface FeatureViews {
		digests: DigestEditionView | null;
	}
}
