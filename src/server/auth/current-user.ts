import { toHttpUrl } from "#/features/feed/model";
import type { UserSummary } from "#/server/session/types";

/**
 * Roles only ever come from the `roles` member of `GET /v1/me`. A body without it, or with
 * anything but a list of text, gives no roles, so nobody is an admin by accident or by a
 * malformed answer.
 */
export function rolesFromBody(body: unknown): string[] {
	const roles = (body as { roles?: unknown } | null)?.roles;
	return Array.isArray(roles)
		? roles.filter((role): role is string => typeof role === "string")
		: [];
}

/** The session's summary of the person from a `GET /v1/me` body. */
export function summaryFromCurrentUser(body: {
	displayName: string;
	githubLogin: string;
	avatarUrl: string | null;
	/** Not in today's contract; read when the API adds it. */
	roles?: unknown;
}): UserSummary {
	return {
		displayName: body.displayName,
		githubLogin: body.githubLogin,
		avatarUrl: body.avatarUrl ? toHttpUrl(body.avatarUrl) : null,
		roles: rolesFromBody(body),
	};
}
