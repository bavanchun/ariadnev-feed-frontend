import { ABSOLUTE_LIMIT_MS } from "./rules";

/** `__Host-` makes the browser refuse the cookie unless it is Secure, has Path=/ and no Domain. */
export const SESSION_COOKIE = "__Host-av-session";

const SECRET_BYTES = 32;
const SECRET_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function toBase64Url(bytes: Uint8Array): string {
	let binary = "";
	for (const byte of bytes) binary += String.fromCharCode(byte);
	return btoa(binary)
		.replace(/\+/g, "-")
		.replace(/\//g, "_")
		.replace(/=+$/, "");
}

/** 256 random bits as base64url; used for session ids, CSRF tokens and sign-in transaction ids. */
export function newSecret(): string {
	return toBase64Url(crypto.getRandomValues(new Uint8Array(SECRET_BYTES)));
}

/** Whether a string has the shape of an id made by `newSecret`. */
export function isSecret(value: string | null | undefined): value is string {
	return typeof value === "string" && SECRET_PATTERN.test(value);
}

const ATTRIBUTES = "Path=/; HttpOnly; Secure; SameSite=Lax";

/** The Set-Cookie value that starts a session. The server-side limits are the real expiry. */
export function serializeSessionCookie(id: string): string {
	return `${SESSION_COOKIE}=${id}; ${ATTRIBUTES}; Max-Age=${Math.floor(ABSOLUTE_LIMIT_MS / 1000)}`;
}

/** The Set-Cookie value that removes the session cookie. */
export function serializeClearedSessionCookie(): string {
	return `${SESSION_COOKIE}=; ${ATTRIBUTES}; Max-Age=0`;
}

/** The session id in a Cookie header, or null when absent or malformed. */
export function readSessionId(cookieHeader: string | null): string | null {
	if (!cookieHeader) return null;
	for (const part of cookieHeader.split(";")) {
		const separator = part.indexOf("=");
		if (separator === -1) continue;
		if (part.slice(0, separator).trim() !== SESSION_COOKIE) continue;
		const value = part.slice(separator + 1).trim();
		return isSecret(value) ? value : null;
	}
	return null;
}
