/** What the web app shows about the signed-in person. Holds no token. */
export type UserSummary = {
	displayName: string;
	githubLogin: string;
	avatarUrl: string | null;
	roles: string[];
};

export type SessionTokens = {
	accessToken: string;
	/** When the access token stops being accepted, in ms since the epoch. */
	accessTokenExpiresAt: number;
	refreshToken: string;
	idToken: string;
};

/**
 * Redeems a refresh token at the token endpoint. It resolves with the rotated tokens, or with
 * null when the endpoint answered `invalid_grant`, which means the session is over. It rejects
 * for every other failure (network error, timeout, a cancelled caller), which leaves the stored
 * tokens unchanged so the next request redeems again.
 */
export type RedeemRefreshToken = (
	refreshToken: string,
) => Promise<RefreshedTokens | null>;

/** The rotated tokens, and the person as the API describes them now when it answered. */
export type RefreshedTokens = SessionTokens & { user?: UserSummary };

export type NewSession = SessionTokens & { user: UserSummary };

export type SessionRecord = NewSession & {
	createdAt: number;
	lastSeenAt: number;
	/** Bound to this session; state-changing requests must send it in a header. */
	csrfToken: string;
};

/** What the browser is sent from the sign-in start, kept server-side until the callback. */
export type AuthTransaction = {
	state: string;
	nonce: string;
	codeVerifier: string;
	returnPath: string;
};

/**
 * Where sessions and sign-in transactions live. The Durable Object store is the only
 * implementation; a different choice of store changes one file that implements this.
 *
 * Invariant: any call that leaves the object holding neither a session nor a sign-in transaction
 * wipes its storage (`deleteAll`). That covers `read`, `touch`, `takeAuthTransaction`, `destroy`
 * and the expiry alarm, so an id nobody signed in with, a used transaction and an ended session
 * leave nothing stored.
 *
 * Refresh (`refreshTokens`) has two conditions:
 * - `redeem` is a callback that runs in the calling request, not in the object. The sign-in
 *   integration keeps that request alive when the browser disconnects (`waitUntil`), so a
 *   rotation that reached the token endpoint is always stored.
 * - Only an `invalid_grant` answer from the token endpoint ends the session. Any other failure
 *   (network error, cancelled caller) leaves the stored tokens unchanged, is rethrown to every
 *   caller that waited for it, and lets the next request redeem again.
 */
export interface SessionStore {
	/** Creates a session under `id` (a fresh random id from `newSessionId`). */
	create(id: string, session: NewSession): Promise<SessionRecord>;
	/** The live session, or null when unknown or expired (an expired one is deleted). */
	read(id: string): Promise<SessionRecord | null>;
	/**
	 * Refreshes the session's tokens: `redeem` runs inside the session, once per rotation, and the
	 * access, refresh and ID tokens are replaced together. `expectedRefreshToken` is the one the
	 * caller saw. Concurrent callers share one redemption; a caller whose token was already
	 * replaced gets the stored session without redeeming. Null when the session is gone or `redeem`
	 * reported `invalid_grant`, which ends it.
	 */
	refreshTokens(
		id: string,
		expectedRefreshToken: string,
		redeem: RedeemRefreshToken,
	): Promise<SessionRecord | null>;
	/** Moves `lastSeenAt` forward when it is stale; returns false when the session is gone. */
	touch(id: string): Promise<boolean>;
	destroy(id: string): Promise<void>;
	putAuthTransaction(id: string, transaction: AuthTransaction): Promise<void>;
	/** Returns the transaction once and deletes it; null when unknown, used or older than 10 minutes. */
	takeAuthTransaction(id: string): Promise<AuthTransaction | null>;
}
