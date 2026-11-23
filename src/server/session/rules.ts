/** Time limits of a session and of a sign-in transaction, as pure functions over timestamps (ms). */

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** A session unused for this long ends; it equals the refresh token's lifetime. */
export const IDLE_LIMIT_MS = 14 * DAY;
/** A session ends this long after sign-in whatever its use; it bounds a stolen cookie. */
export const ABSOLUTE_LIMIT_MS = 30 * DAY;
/** A sign-in transaction (state, nonce, verifier) lives this long and is read once. */
export const AUTH_TRANSACTION_TTL_MS = 10 * MINUTE;
/** `lastSeenAt` moves forward at most this often, so a busy page does not write on every request. */
export const TOUCH_INTERVAL_MS = 5 * MINUTE;

export type SessionClock = { createdAt: number; lastSeenAt: number };

/** The moment the session ends: whichever of the idle and absolute limits comes first. */
export function sessionExpiresAt({
	createdAt,
	lastSeenAt,
}: SessionClock): number {
	return Math.min(lastSeenAt + IDLE_LIMIT_MS, createdAt + ABSOLUTE_LIMIT_MS);
}

export function isSessionExpired(clock: SessionClock, now: number): boolean {
	return now >= sessionExpiresAt(clock);
}

/** Whether a request at `now` should move `lastSeenAt` forward. */
export function shouldTouch(
	{ lastSeenAt }: SessionClock,
	now: number,
): boolean {
	return now - lastSeenAt >= TOUCH_INTERVAL_MS;
}

export function isAuthTransactionExpired(
	createdAt: number,
	now: number,
): boolean {
	return now >= createdAt + AUTH_TRANSACTION_TTL_MS;
}
