import type { SessionRecord } from "./session/types";

/** The session a request belongs to, loaded once by the request middleware. */
export type RequestSession = { id: string; record: SessionRecord } | null;

export type RequestContext = {
	session: RequestSession;
	/** Reserved for the script nonce of a future Content-Security-Policy; the handler's own type has it. */
	nonce?: string;
};

declare module "@tanstack/react-router" {
	interface Register {
		server: { requestContext: RequestContext };
	}
}

/**
 * The session in a server function's context. Start types that context from the middleware of
 * the function alone, so the value the request middleware put there is read through this guard.
 */
export function sessionOf(context: unknown): RequestSession {
	return (context as Partial<RequestContext> | undefined)?.session ?? null;
}
