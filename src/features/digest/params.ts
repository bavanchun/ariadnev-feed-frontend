import { z } from "zod/mini";

/** A calendar day written `YYYY-MM-DD` that exists (so `2026-02-30` is not one). */
const day = z.string().check(
	z.regex(/^\d{4}-\d{2}-\d{2}$/),
	z.refine((value) => {
		const parsed = new Date(`${value}T00:00:00Z`);
		return (
			!Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value)
		);
	}),
);

export const digestParamsSchema = z.object({ date: day });
export type DigestParams = z.infer<typeof digestParamsSchema>;
