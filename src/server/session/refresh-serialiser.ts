import type { SessionDatabase } from "./session-database";
import type { RedeemRefreshToken, SessionRecord } from "./types";

/**
 * Lets one session's tokens be refreshed once, however many requests find them stale at the
 * same moment. The first caller redeems the refresh token; callers that arrive while that is
 * under way share its outcome, and a caller that arrives later with a refresh token the session
 * has since replaced adopts the stored tokens. The identity provider therefore sees one
 * redemption per rotation: redeeming an old token twice would revoke the whole chain.
 *
 * It lives inside the session's Durable Object, so there is exactly one of it per session.
 */
export class RefreshSerialiser {
	private inFlight: Promise<SessionRecord | null> | null = null;

	constructor(private readonly database: SessionDatabase) {}

	/**
	 * Returns the session with fresh tokens, or null when it is gone. `expectedRefreshToken` is
	 * the one the caller saw when it decided to refresh. A rejection from `redeem` (any failure that
	 * is not `invalid_grant`) reaches every caller that waited for it and leaves the stored tokens
	 * as they were.
	 */
	refresh(
		expectedRefreshToken: string,
		redeem: RedeemRefreshToken,
	): Promise<SessionRecord | null> {
		if (this.inFlight) return this.inFlight;
		const record = this.database.read();
		if (!record) return Promise.resolve(null);
		if (record.refreshToken !== expectedRefreshToken)
			return Promise.resolve(record);

		const attempt = (async () => {
			try {
				const tokens = await redeem(record.refreshToken);
				if (!tokens) {
					// The provider refused the refresh token for good: the session is over.
					this.database.destroy();
					return null;
				}
				return this.database.updateTokens(tokens);
			} finally {
				this.inFlight = null;
			}
		})();
		this.inFlight = attempt;
		return attempt;
	}
}
