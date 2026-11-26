import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const pageInput = z.object({
	cursor: z.string().max(512).nullish(),
	limit: z.number().int().min(1).max(50).optional(),
});

/**
 * One page of the feed. `cursor` is the continuation value of the page before it (the API's
 * `next` link); it is checked on the server and never fetched as given.
 */
export const getFeedPage = createServerFn({ method: "GET" })
	.validator(pageInput)
	.handler(async ({ data }) => {
		// Loaded when a request arrives, so importing this file (as the source registry does)
		// never pulls the Worker's bindings into a module graph that has none.
		const { loadFeedPageForRequest } = await import("./feed-runtime");
		return loadFeedPageForRequest(data);
	});

/** One story by id; an unknown id answers 404. */
export const getFeedItem = createServerFn({ method: "GET" })
	.validator(z.object({ id: z.string().min(1).max(128) }))
	.handler(async ({ data }) => {
		const { loadFeedItemForRequest } = await import("./feed-runtime");
		return loadFeedItemForRequest(data.id);
	});
