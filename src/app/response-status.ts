import { createServerFn } from "@tanstack/react-start";
import { setResponseStatus } from "@tanstack/react-start/server";

// The router answers a failed route load with 500, whatever the error was. A visitor who may not
// open a page must get 403, so the server render states it before the page is streamed.
export const sendForbiddenStatus = createServerFn({ method: "GET" }).handler(
	(): null => {
		setResponseStatus(403);
		return null;
	},
);
