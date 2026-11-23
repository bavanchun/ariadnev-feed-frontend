import { DatabaseSync } from "node:sqlite";
import type { SqlRunner } from "#/server/session/session-database";

/** A real SQLite database that answers the same `exec` shape as a Durable Object's storage. */
export function sqliteRunner(): SqlRunner {
	const database = new DatabaseSync(":memory:");
	return {
		exec<T>(query: string, ...bindings: Array<string | number | null>) {
			const rows = database.prepare(query).all(...bindings) as T[];
			return { toArray: () => rows };
		},
	};
}

/** A clock a test moves by hand. */
export function manualClock(start = 1_700_000_000_000) {
	let current = start;
	return {
		now: () => current,
		advance(ms: number) {
			current += ms;
		},
	};
}
