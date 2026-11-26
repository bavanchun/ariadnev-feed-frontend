import { describe, expect, it } from "vitest";
import { discover } from "#/server/auth/oidc";
import discovery from "./bff-support/discovery-document.json" with {
	type: "json",
};
import { ISSUER } from "./bff-support/fake-provider";

function discoveryFetch(document: unknown) {
	const urls: string[] = [];
	const implementation: typeof fetch = async (input) => {
		urls.push(
			typeof input === "string"
				? input
				: input instanceof URL
					? input.href
					: input.url,
		);
		return new Response(JSON.stringify(document), {
			headers: { "Content-Type": "application/json" },
		});
	};
	return { urls, implementation };
}

describe("discovery", () => {
	it("reads the document under the issuer and keeps the issuer's trailing slash exactly", async () => {
		const { urls, implementation } = discoveryFetch(discovery);
		const server = await discover(ISSUER, implementation);
		expect(urls).toEqual([
			"http://localhost:18081/v1/.well-known/openid-configuration",
		]);
		expect(server.issuer).toBe("http://localhost:18081/v1/");
	});

	it("refuses a document whose issuer differs from the configured one, even by a trailing slash", async () => {
		const { implementation } = discoveryFetch({
			...discovery,
			issuer: "http://localhost:18081/v1",
		});
		await expect(discover(ISSUER, implementation)).rejects.toBeDefined();
	});
});
