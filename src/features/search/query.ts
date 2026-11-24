import { z } from "zod";

/** The search address: the text and the kind of result. A value that does not fit is dropped. */
export const searchQuerySchema = z.object({
	q: z.string().max(200).optional().catch(undefined),
	type: z.enum(["repos", "news", "digests"]).optional().catch(undefined),
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;
