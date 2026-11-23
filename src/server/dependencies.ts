import "@tanstack/react-start/server-only";
import { getEnv } from "./bindings";
import type { Dependencies } from "./middleware";
import { DurableSessionStore } from "./session/durable-session-store";

/** The environment and session store of the running Worker. */
export function getDependencies(): Dependencies {
	const env = getEnv();
	return {
		env,
		store: env.session ? new DurableSessionStore(env.session) : null,
	};
}
