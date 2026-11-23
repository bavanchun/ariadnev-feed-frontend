import "@tanstack/react-start/server-only";
import { env } from "cloudflare:workers";
import { parseEnv, type ServerEnv } from "./env";

/** The configuration of the running Worker. Server code only. */
export function getEnv(): ServerEnv {
	return parseEnv(env);
}
