import { notFound } from "@tanstack/react-router";
import type { z } from "zod/mini";

/**
 * Checks a route's path parameters against a schema and answers with the 404 screen when they
 * do not fit, so an address such as `/repos/-/x` or `/digest/2026-13-40` never reaches a screen.
 */
export function requireParams<T extends z.ZodMiniType>(
	schema: T,
	params: unknown,
): z.infer<T> {
	const parsed = schema.safeParse(params);
	if (!parsed.success) throw notFound();
	return parsed.data;
}
