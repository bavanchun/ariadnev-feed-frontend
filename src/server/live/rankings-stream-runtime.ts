import "@tanstack/react-start/server-only";
import { loadAnonymousRoot } from "#/server/availability-runtime";
import { getEnv } from "#/server/bindings";
import { handleRankingsStream } from "./rankings-stream";

const STREAM_PATH = "/api/live/rankings";

/** Loads the Worker configuration and anonymous API root only for this route. */
export function handleRankingsStreamRequest(
	request: Request,
): Promise<Response | null> {
	if (new URL(request.url).pathname !== STREAM_PATH)
		return Promise.resolve(null);
	return handleRankingsStream(request, {
		apiBaseUrl: getEnv().apiBaseUrl,
		loadAnonymousRoot,
		fetchImplementation: fetch,
	});
}
