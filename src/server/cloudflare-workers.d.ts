// The part of the Workers runtime API this app uses, declared here because the full generated
// type file is large and would pull the whole runtime surface into every type check.
declare module "cloudflare:workers" {
	interface SqlStorageCursor<T> extends Iterable<T> {
		toArray(): T[];
		one(): T;
	}

	interface DurableObjectStorage {
		sql: {
			exec<T = Record<string, string | number | null>>(
				query: string,
				...bindings: Array<string | number | null>
			): SqlStorageCursor<T>;
		};
		getAlarm(): Promise<number | null>;
		setAlarm(scheduledTime: number): Promise<void>;
		deleteAlarm(): Promise<void>;
		deleteAll(): Promise<void>;
		transactionSync<T>(closure: () => T): T;
	}

	interface DurableObjectState {
		storage: DurableObjectStorage;
		blockConcurrencyWhile<T>(callback: () => Promise<T>): Promise<T>;
	}

	/** A stub exposes the public methods of the object, each returning a promise. */
	type DurableObjectStub<T> = {
		[K in keyof T as T[K] extends (...args: never[]) => unknown
			? K
			: never]: T[K] extends (...args: infer A) => infer R
			? (...args: A) => Promise<Awaited<R>>
			: never;
	};

	interface DurableObjectNamespace<T = unknown> {
		getByName(name: string): DurableObjectStub<T>;
	}

	export abstract class DurableObject<Env = unknown> {
		constructor(ctx: DurableObjectState, env: Env);
		protected ctx: DurableObjectState;
		protected env: Env;
		alarm?(): void | Promise<void>;
	}

	export const env: Cloudflare.Env;

	/** Keeps the request's work running after the response has been sent. */
	export function waitUntil(promise: Promise<unknown>): void;

	export type { DurableObjectNamespace };
}

declare namespace Cloudflare {
	interface Env {
		API_BASE_URL?: string;
		PUBLIC_ORIGIN?: string;
		OIDC_ISSUER?: string;
		OIDC_CLIENT_ID?: string;
		OIDC_CLIENT_SECRET?: string;
		SESSION: import("cloudflare:workers").DurableObjectNamespace<
			import("./session/session-object").SessionObject
		>;
	}
}
