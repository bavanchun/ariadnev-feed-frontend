import { getRouteApi } from "@tanstack/react-router";

/** The root route by id, so shell code can read its context without importing the route file. */
export const rootRoute = getRouteApi("__root__");
