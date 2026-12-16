import "@tanstack/react-start/server-only";
import { apiFetch } from "#/lib/api/client";
import {
	getGetRankingUrl,
	getGetRepositoryUrl,
} from "#/lib/api/generated/client/ariadnevFeedAPI";
import { ApiUnreachable } from "#/lib/api/problem";
import { getEnv } from "#/server/bindings";
import { createPublicCache } from "#/server/public-cache";
import type { RepositoriesServiceDependencies } from "./repos-service";
import { loadCompare, loadRepository } from "./repos-service";

const cache: RepositoriesServiceDependencies["cache"] = createPublicCache();

function dependencies(): RepositoriesServiceDependencies {
	return {
		request: (url, init) =>
			apiFetch<Awaited<ReturnType<RepositoriesServiceDependencies["request"]>>>(
				url,
				init,
			),
		urls: {
			repository: getGetRepositoryUrl,
			ranking: getGetRankingUrl,
		},
		cache,
	};
}

export const loadRepositoryForRequest = (params: {
	owner: string;
	name: string;
}) => {
	if (!getEnv().apiBaseUrl) throw new ApiUnreachable();
	return loadRepository(params, dependencies());
};

export const loadCompareForRequest = (ids: string[]) => {
	if (!getEnv().apiBaseUrl) throw new ApiUnreachable();
	return loadCompare(ids, dependencies());
};
