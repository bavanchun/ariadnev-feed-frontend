import { processDiscoveryResponse } from "oauth4webapi";
import { describe, expect, it } from "vitest";
import { parseEnv } from "#/server/env";
import discoveryDocument from "./bff-support/discovery-document.json" with {
	type: "json",
};

describe("parseEnv", () => {
	it("is entirely unset by default, which is the API-not-configured mode", () => {
		expect(parseEnv({})).toEqual({
			apiBaseUrl: null,
			publicOrigin: null,
			oidcIssuer: null,
			oidcClientId: null,
			oidcClientSecret: null,
			session: null,
		});
	});

	it("treats empty and blank values as unset", () => {
		const env = parseEnv({
			API_BASE_URL: "",
			PUBLIC_ORIGIN: "  ",
			OIDC_CLIENT_ID: "\n",
		});
		expect(env.apiBaseUrl).toBeNull();
		expect(env.publicOrigin).toBeNull();
		expect(env.oidcClientId).toBeNull();
	});

	it("drops trailing slashes from the API base URL and reduces the public origin to an origin", () => {
		const env = parseEnv({
			API_BASE_URL: "http://localhost:18081/",
			PUBLIC_ORIGIN: "https://feed.example/some/path",
		});
		expect(env.apiBaseUrl).toBe("http://localhost:18081");
		expect(env.publicOrigin).toBe("https://feed.example");
	});

	it("keeps the issuer exactly as configured, trailing slash included", () => {
		expect(
			parseEnv({ OIDC_ISSUER: "http://localhost:18081/v1/" }).oidcIssuer,
		).toBe("http://localhost:18081/v1/");
		expect(
			parseEnv({ OIDC_ISSUER: " https://id.example/v1 " }).oidcIssuer,
		).toBe("https://id.example/v1");
	});

	it("accepts the configured issuer as the issuer of the backend's discovery document", async () => {
		const { oidcIssuer } = parseEnv({
			OIDC_ISSUER: "http://localhost:18081/v1/",
		});
		expect(oidcIssuer).toBe(discoveryDocument.issuer);
		// The library compares the issuer as an exact string, as ID token validation later does.
		const metadata = await processDiscoveryResponse(
			new URL(oidcIssuer ?? ""),
			new Response(JSON.stringify(discoveryDocument), {
				headers: { "Content-Type": "application/json" },
			}),
		);
		expect(metadata.issuer).toBe("http://localhost:18081/v1/");
		// The same document is refused when the issuer lost its slash.
		await expect(
			processDiscoveryResponse(
				new URL("http://localhost:18081/v1"),
				new Response(JSON.stringify(discoveryDocument), {
					headers: { "Content-Type": "application/json" },
				}),
			),
		).rejects.toThrow();
	});

	it("refuses values that are not http(s) URLs", () => {
		const env = parseEnv({
			API_BASE_URL: "ftp://x",
			PUBLIC_ORIGIN: "not a url",
			OIDC_ISSUER: "x",
		});
		expect(env.apiBaseUrl).toBeNull();
		expect(env.publicOrigin).toBeNull();
		expect(env.oidcIssuer).toBeNull();
	});

	it("keeps the client id and secret as given, trimmed", () => {
		const env = parseEnv({
			OIDC_CLIENT_ID: " web ",
			OIDC_CLIENT_SECRET: " s3 ",
		});
		expect(env.oidcClientId).toBe("web");
		expect(env.oidcClientSecret).toBe("s3");
	});
});
