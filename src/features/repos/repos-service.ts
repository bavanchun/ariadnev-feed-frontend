import {
	GetRankingResponse,
	GetRepositoryResponse,
} from "#/lib/api/generated/schemas";
import { ApiProblem } from "#/lib/api/problem";
import type { PublicCache } from "#/server/public-cache";
import { type PublicRequest, readPublic } from "#/server/public-read";
import type { CompareView } from "./compare-model";
import { mapCompare, mapRepository } from "./map-repository";
import { repoParamsSchema } from "./params";
import type { RepositoryView } from "./repo-model";

export type RepositoriesServiceDependencies = {
	request: PublicRequest;
	urls: {
		repository: (owner: string, name: string) => string;
		ranking: (
			period: "day" | "week" | "month",
			params: { limit: number },
		) => string;
	};
	cache: PublicCache<unknown>;
};

const rankingNotPublished =
	"https://feed.ariadnev.com/problems/ranking-not-published";

async function readRepository(
	owner: string,
	name: string,
	deps: RepositoriesServiceDependencies,
) {
	return readPublic(deps.urls.repository(owner, name), deps, (data) =>
		GetRepositoryResponse.parse(data),
	);
}

async function readWeekRanking(deps: RepositoriesServiceDependencies) {
	return readPublic(deps.urls.ranking("week", { limit: 10 }), deps, (data) =>
		GetRankingResponse.parse(data),
	);
}

function isRepositoryNotFound(error: unknown): boolean {
	return error instanceof ApiProblem && error.status === 404;
}

function isRankingNotPublished(error: unknown): boolean {
	return (
		error instanceof ApiProblem &&
		error.status === 404 &&
		error.type === rankingNotPublished
	);
}

async function settleReads<T extends readonly unknown[]>(
	reads: { [K in keyof T]: Promise<T[K]> },
	repositoryReadCount: number,
): Promise<T> {
	const failures: unknown[] = [];
	const settled = await Promise.allSettled(
		reads.map((read) =>
			read.catch((error: unknown) => {
				failures.push(error);
				throw error;
			}),
		),
	);
	const repositoryNotFound = settled
		.slice(0, repositoryReadCount)
		.find(
			(result): result is PromiseRejectedResult =>
				result.status === "rejected" && isRepositoryNotFound(result.reason),
		);
	if (repositoryNotFound) throw repositoryNotFound.reason;
	if (failures.length > 0) throw failures[0];
	return settled.map(
		(result) => (result as PromiseFulfilledResult<unknown>).value,
	) as unknown as T;
}

/** A repository detail page from the public repository resource. */
export async function loadRepository(
	params: { owner: string; name: string },
	deps: RepositoriesServiceDependencies,
): Promise<RepositoryView> {
	const parsed = repoParamsSchema.safeParse(params);
	if (!parsed.success) throw notFound();
	const [repository, ranking] = await settleReads(
		[
			readRepository(parsed.data.owner, parsed.data.name, deps),
			readWeekRanking(deps).catch((error: unknown) => {
				if (isRankingNotPublished(error)) return null;
				throw error;
			}),
		] as const,
		1,
	);
	return mapRepository(repository, ranking?.asOf ?? null);
}

/** A comparison, with every repository read concurrently and the shared candidate ranking. */
export async function loadCompare(
	ids: string[],
	deps: RepositoriesServiceDependencies,
): Promise<CompareView> {
	if (ids.length > 4)
		throw badRequest("A comparison can include at most four repositories.");
	const parsed = ids.map((id) => {
		const slash = id.indexOf("/");
		if (slash < 1 || slash !== id.lastIndexOf("/")) throw notFound();
		const result = repoParamsSchema.safeParse({
			owner: id.slice(0, slash),
			name: id.slice(slash + 1),
		});
		if (!result.success) throw notFound();
		return result.data;
	});
	const [...results] = await settleReads(
		[
			...parsed.map(({ owner, name }) => readRepository(owner, name, deps)),
			readWeekRanking(deps).catch((error: unknown) => {
				if (isRankingNotPublished(error)) return null;
				throw error;
			}),
		] as const,
		parsed.length,
	);
	const ranking = results.pop() as Awaited<
		ReturnType<typeof readWeekRanking>
	> | null;
	const repositories = results as Awaited<ReturnType<typeof readRepository>>[];
	return mapCompare(repositories, ranking);
}

function notFound() {
	return new ApiProblem({
		status: 404,
		title: "Not Found",
		detail: "No such repository.",
	});
}

function badRequest(detail: string) {
	return new ApiProblem({ status: 400, title: "Bad Request", detail });
}
