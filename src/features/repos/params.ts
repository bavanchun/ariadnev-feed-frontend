import { z } from "zod/mini";

/** A GitHub account name: letters, digits and single hyphens inside, at most 39 characters. */
const owner = z
	.string()
	.check(z.regex(/^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/));

/** A GitHub repository name: letters, digits, `.`, `_` and `-`, never `.` or `..` alone. */
const name = z.string().check(
	z.regex(/^[A-Za-z0-9._-]{1,100}$/),
	z.refine((value) => value !== "." && value !== ".."),
);

export const repoParamsSchema = z.object({ owner, name });
export type RepoParams = z.infer<typeof repoParamsSchema>;
