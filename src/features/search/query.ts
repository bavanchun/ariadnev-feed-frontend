import { z } from "zod/mini";

/** The search address: the text and the kind of result. A value that does not fit is dropped. */
export const searchQuerySchema = z.object({
	q: z.catch(z.optional(z.string().check(z.maxLength(200))), undefined),
	type: z.catch(z.optional(z.enum(["repos", "news", "digests"])), undefined),
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;
