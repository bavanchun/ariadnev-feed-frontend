import type { SessionRecord } from "./types";

/** What the browser may know about the signed-in person. */
export type SessionSummary = {
	displayName: string;
	githubLogin: string;
	avatarUrl: string | null;
	/** Empty until the backend adds roles. */
	roles: string[];
};

/** The view model of a session. It copies the four fields and nothing else, so no token can leak. */
export function summarize(
	record: SessionRecord | null | undefined,
): SessionSummary | null {
	if (!record) return null;
	const { displayName, githubLogin, avatarUrl, roles } = record.user;
	return { displayName, githubLogin, avatarUrl, roles: [...roles] };
}
