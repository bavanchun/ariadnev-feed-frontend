import type { DurableObjectNamespace } from "cloudflare:workers";
import type { SessionObject } from "./session/session-object";

/** What the Worker is configured with, after trimming and with empty values treated as unset. */
export type ServerEnv = {
	/** Base URL of the backend API. Unset means the app runs in "API not configured" mode. */
	apiBaseUrl: string | null;
	/** The origin the app is served from; the CSRF check compares request origins with it. */
	publicOrigin: string | null;
	oidcIssuer: string | null;
	oidcClientId: string | null;
	/** Secret. Never leaves the server and is never logged. */
	oidcClientSecret: string | null;
	session: DurableObjectNamespace<SessionObject> | null;
};

type RawEnv = {
	API_BASE_URL?: string;
	PUBLIC_ORIGIN?: string;
	OIDC_ISSUER?: string;
	OIDC_CLIENT_ID?: string;
	OIDC_CLIENT_SECRET?: string;
	SESSION?: DurableObjectNamespace<SessionObject>;
};

function text(value: string | undefined): string | null {
	const trimmed = value?.trim();
	return trimmed ? trimmed : null;
}

function origin(value: string | undefined): string | null {
	const raw = text(value);
	if (!raw) return null;
	try {
		return new URL(raw).origin;
	} catch {
		return null;
	}
}

function baseUrl(value: string | undefined): string | null {
	const raw = text(value);
	if (!raw) return null;
	try {
		const url = new URL(raw);
		return url.protocol === "http:" || url.protocol === "https:"
			? url.href.replace(/\/+$/, "")
			: null;
	} catch {
		return null;
	}
}

/**
 * An absolute http(s) URL kept exactly as configured. The issuer is compared as an exact string
 * with the `issuer` of the discovery document and with the `iss` of every ID token, so a
 * trailing slash the backend publishes must survive.
 */
function absoluteUrl(value: string | undefined): string | null {
	const raw = text(value);
	if (!raw) return null;
	try {
		const { protocol } = new URL(raw);
		return protocol === "http:" || protocol === "https:" ? raw : null;
	} catch {
		return null;
	}
}

/** Turns the raw Worker bindings into typed values. Pure, so it can be tested without a runtime. */
export function parseEnv(raw: RawEnv): ServerEnv {
	return {
		apiBaseUrl: baseUrl(raw.API_BASE_URL),
		publicOrigin: origin(raw.PUBLIC_ORIGIN),
		oidcIssuer: absoluteUrl(raw.OIDC_ISSUER),
		oidcClientId: text(raw.OIDC_CLIENT_ID),
		oidcClientSecret: text(raw.OIDC_CLIENT_SECRET),
		session: raw.SESSION ?? null,
	};
}
