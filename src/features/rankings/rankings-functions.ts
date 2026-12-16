import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { type HomeTileId, homeTileIds } from "#/features/home/catalogue";
import { periods } from "./model";

/** One period's ranking, or the state that says it is still being collected. */
export const getRankings = createServerFn({ method: "GET" })
	.validator(z.object({ period: z.enum(periods) }))
	.handler(async ({ data }) => {
		// Loaded when a request arrives, so importing this file (as the source registry does)
		// never pulls the Worker's bindings into a module graph that has none.
		const { loadRankingsForRequest } = await import("./rankings-runtime");
		return loadRankingsForRequest(data.period);
	});

/** What one home tile draws from the rankings. */
export const getRankingTile = createServerFn({ method: "GET" })
	.validator(
		z.object({
			tile: z.enum(homeTileIds as [HomeTileId, ...HomeTileId[]]),
		}),
	)
	.handler(async ({ data }) => {
		const { loadRankingTileForRequest } = await import("./rankings-runtime");
		return loadRankingTileForRequest(data.tile);
	});
