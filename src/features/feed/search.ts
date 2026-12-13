import { z } from "zod/mini";

/**
 * The feed's address query. A value that does not fit is dropped rather than failing the
 * page, so a stale or mistyped link still shows the feed.
 */
export const feedSearchSchema = z.object({
	language: z.catch(z.optional(z.enum(["vi", "en"])), undefined),
	source: z.catch(z.optional(z.string().check(z.maxLength(64))), undefined),
	cursor: z.catch(z.optional(z.string().check(z.maxLength(512))), undefined),
});

export type FeedSearch = z.infer<typeof feedSearchSchema>;
