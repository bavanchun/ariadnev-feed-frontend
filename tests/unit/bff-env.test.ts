import { describe, expect, it } from "vitest";
import { parseEnv } from "#/server/env";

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

	it("drops trailing slashes from base URLs and reduces the public origin to an origin", () => {
		const env = parseEnv({
			API_BASE_URL: "http://localhost:18081/",
			PUBLIC_ORIGIN: "https://feed.example/some/path",
			OIDC_ISSUER: "http://localhost:18081/v1/",
		});
		expect(env.apiBaseUrl).toBe("http://localhost:18081");
		expect(env.publicOrigin).toBe("https://feed.example");
		expect(env.oidcIssuer).toBe("http://localhost:18081/v1");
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
