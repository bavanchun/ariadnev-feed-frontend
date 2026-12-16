import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { ApiProblem } from "#/lib/api/problem";
import { repoParamsSchema } from "./params";

const repositoryInput = z
	.object({
		kind: z.literal("repository"),
		owner: z.string(),
		name: z.string(),
	})
	.transform((data) => {
		const params = repoParamsSchema.safeParse(data);
		if (!params.success) {
			throw new ApiProblem({
				status: 404,
				title: "Not Found",
				detail: "No such repository.",
			});
		}
		return { kind: data.kind, ...params.data };
	});
const compareInput = z.object({
	kind: z.literal("compare"),
	ids: z.array(z.string().max(202)).max(4),
});

export const getRepositoryView = createServerFn({ method: "GET" })
	.validator(z.union([repositoryInput, compareInput]))
	.handler(async ({ data }) => {
		const { loadRepositoryForRequest, loadCompareForRequest } = await import(
			"./repos-runtime"
		);
		if (data.kind === "repository") return loadRepositoryForRequest(data);
		return loadCompareForRequest(data.ids);
	});
