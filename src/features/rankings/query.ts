import { z } from "zod";
import { type Period, periods } from "./model";

export const sorts = ["rank", "gained", "growth", "stars", "name"] as const;
export type Sort = (typeof sorts)[number];
export type Direction = "asc" | "desc";

/** The rankings' address query; a value that does not fit is dropped, so a stale link still opens. */
export const rankingsSearchSchema = z.object({
	period: z.enum(periods).optional().catch(undefined),
	lang: z.string().max(40).optional().catch(undefined),
	q: z.string().max(100).optional().catch(undefined),
	sort: z.enum(sorts).optional().catch(undefined),
	dir: z.enum(["asc", "desc"]).optional().catch(undefined),
});
export type RankingsSearch = z.infer<typeof rankingsSearchSchema>;

/** What the controls show: every field has a value. */
export type RankingsQuery = {
	period: Period;
	lang: string;
	q: string;
	sort: Sort;
	dir: Direction;
};

export const defaultDir = (sort: Sort): Direction =>
	sort === "rank" || sort === "name" ? "asc" : "desc";

export function resolveQuery(search: RankingsSearch): RankingsQuery {
	const sort = search.sort ?? "rank";
	return {
		period: search.period ?? "day",
		lang: search.lang ?? "",
		q: search.q ?? "",
		sort,
		dir: search.dir ?? defaultDir(sort),
	};
}

/** The address query for these controls: a default is left out, so the plain address stays short. */
export function toSearch(query: RankingsQuery): RankingsSearch {
	return {
		period: query.period === "day" ? undefined : query.period,
		lang: query.lang || undefined,
		q: query.q || undefined,
		sort: query.sort === "rank" ? undefined : query.sort,
		dir: query.dir === defaultDir(query.sort) ? undefined : query.dir,
	};
}
