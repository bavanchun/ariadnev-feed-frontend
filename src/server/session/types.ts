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
 */
export interface SessionStore {
	/** Creates a session under `id` (a fresh random id from `newSessionId`). */
	create(id: string, session: NewSession): Promise<SessionRecord>;
	/** The live session, or null when unknown or expired (an expired one is deleted). */
	read(id: string): Promise<SessionRecord | null>;
	/** Replaces access, refresh and ID tokens together, serialised inside the session. */
	updateTokens(
		id: string,
		tokens: SessionTokens,
	): Promise<SessionRecord | null>;
	/** Moves `lastSeenAt` forward when it is stale; returns false when the session is gone. */
	touch(id: string): Promise<boolean>;
	destroy(id: string): Promise<void>;
	putAuthTransaction(id: string, transaction: AuthTransaction): Promise<void>;
	/** Returns the transaction once and deletes it; null when unknown, used or older than 10 minutes. */
	takeAuthTransaction(id: string): Promise<AuthTransaction | null>;
}
