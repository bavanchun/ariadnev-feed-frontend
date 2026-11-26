import "@tanstack/react-start/server-only";
import { getEnv } from "#/server/bindings";
import { createApiFetch } from "./fetcher";

/**
 * The request function behind the generated client. Server code only: importing this file from
 * a client module fails the build, so the API base URL and the tokens never reach the browser.
 */
export const apiFetch = createApiFetch({
	getBaseUrl: () => getEnv().apiBaseUrl,
});
