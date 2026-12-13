import { isSecret } from "#/server/session/cookie";

/** Carries the id of the pending sign-in transaction from the sign-in start to the callback. */
export const AUTH_COOKIE = "__Host-av-auth";

const TRANSACTION_MAX_AGE_SECONDS = 10 * 60;
// Lax, not Strict: the callback is a top-level navigation that starts on the backend's origin.
const ATTRIBUTES = "Path=/; HttpOnly; Secure; SameSite=Lax";

export function serializeAuthCookie(transactionId: string): string {
	return `${AUTH_COOKIE}=${transactionId}; ${ATTRIBUTES}; Max-Age=${TRANSACTION_MAX_AGE_SECONDS}`;
}

export function serializeClearedAuthCookie(): string {
	return `${AUTH_COOKIE}=; ${ATTRIBUTES}; Max-Age=0`;
}

/** The transaction id in a Cookie header, or null when absent or malformed. */
export function readAuthTransactionId(
	cookieHeader: string | null,
): string | null {
	if (!cookieHeader) return null;
	for (const part of cookieHeader.split(";")) {
		const separator = part.indexOf("=");
		if (separator === -1) continue;
		if (part.slice(0, separator).trim() !== AUTH_COOKIE) continue;
		const value = part.slice(separator + 1).trim();
		return isSecret(value) ? value : null;
	}
	return null;
}
