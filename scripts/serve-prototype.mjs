// Serves prototypes/depth-v2 read-only on PROTOTYPE_PORT so the fidelity tests can open the
// approved design next to the product. Test infrastructure only: nothing in src/ imports it.

import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(
	fileURLToPath(new URL("../prototypes/depth-v2", import.meta.url)),
);
const port = Number(process.env.PROTOTYPE_PORT ?? 4174);

const types = {
	".html": "text/html; charset=utf-8",
	".js": "text/javascript; charset=utf-8",
	".css": "text/css; charset=utf-8",
	".json": "application/json; charset=utf-8",
	".svg": "image/svg+xml",
	".png": "image/png",
	".woff2": "font/woff2",
};

const server = createServer(async (request, response) => {
	if (request.method !== "GET" && request.method !== "HEAD") {
		response.writeHead(405, { allow: "GET, HEAD" }).end();
		return;
	}
	let pathname;
	try {
		pathname = decodeURIComponent(
			new URL(request.url ?? "/", "http://localhost").pathname,
		);
	} catch {
		response.writeHead(400).end();
		return;
	}
	const target = normalize(
		join(root, pathname.endsWith("/") ? `${pathname}index.html` : pathname),
	);
	// A path that leaves the prototype folder (for example through "..") is refused.
	if (target !== root && !target.startsWith(root + sep)) {
		response.writeHead(403).end();
		return;
	}
	try {
		const body = await readFile(target);
		response.writeHead(200, {
			"content-type": types[extname(target)] ?? "application/octet-stream",
			"cache-control": "no-store",
		});
		response.end(request.method === "HEAD" ? undefined : body);
	} catch {
		response.writeHead(404).end();
	}
});

server.listen(port, "127.0.0.1");
for (const signal of ["SIGINT", "SIGTERM"]) {
	process.on(signal, () => server.close(() => process.exit(0)));
}
