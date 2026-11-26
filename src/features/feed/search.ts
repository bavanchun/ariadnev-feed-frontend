import { z } from "zod";

/**
 * The feed's address query. A value that does not fit is dropped rather than failing the
 * page, so a stale or mistyped link still shows the feed.
 */
export const feedSearchSchema = z.object({
	language: z.enum(["vi", "en"]).optional().catch(undefined),
	source: z.string().max(64).optional().catch(undefined),
	cursor: z.string().max(512).optional().catch(undefined),
});

export type FeedSearch = z.infer<typeof feedSearchSchema>;
