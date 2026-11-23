/**
 * Keeps one value for a short time so a burst of page views costs the backend one call.
 * Only public documents that are the same for everyone may go through it, never anything
 * fetched with a token. A failure is remembered for a few seconds, so a backend that is down
 * is not asked again by every request.
 */
export type Memo<T> = { get(load: () => Promise<T>): Promise<T> };

export function createMemo<T>(
	ttlMs: number,
	{
		failureTtlMs = 5_000,
		now = Date.now,
	}: { failureTtlMs?: number; now?: () => number } = {},
): Memo<T> {
	let entry: { expiresAt: number; result: Promise<T> } | null = null;
	return {
		get(load) {
			if (entry && now() < entry.expiresAt) return entry.result;
			const result = load();
			const current = { expiresAt: now() + ttlMs, result };
			entry = current;
			result.catch(() => {
				// Shorten the life of a failed entry; a newer entry is left alone.
				if (entry === current) current.expiresAt = now() + failureTtlMs;
			});
			return result;
		},
	};
}
