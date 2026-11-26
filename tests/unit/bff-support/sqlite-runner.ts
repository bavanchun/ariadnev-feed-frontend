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

/**
 * A database that also models what a Durable Object's `deleteAll` does to SQLite storage: it
 * removes the tables, not only the rows. `tables()` lists what currently exists.
 */
export function wipeableSqliteRunner() {
	const database = new DatabaseSync(":memory:");
	const runner: SqlRunner = {
		exec<T>(query: string, ...bindings: Array<string | number | null>) {
			const rows = database.prepare(query).all(...bindings) as T[];
			return { toArray: () => rows };
		},
	};
	const tables = () =>
		(
			database
				.prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`)
				.all() as Array<{ name: string }>
		).map((row) => row.name);
	return {
		runner,
		tables,
		deleteAll() {
			for (const name of tables()) database.exec(`DROP TABLE "${name}"`);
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
