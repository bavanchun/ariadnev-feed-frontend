import { describe, expect, it } from "vitest";
import { checkEndpoint } from "#/features/account/ssrf";

const refused = (address: string) => {
	const verdict = checkEndpoint(address);
	expect(verdict.ok, address).toBe(false);
	return verdict.ok ? null : verdict;
};

describe("the custom endpoint check", () => {
	it("accepts a public https address and names its host", () => {
		expect(checkEndpoint("https://api.example.com/v1")).toEqual({
			ok: true,
			host: "api.example.com",
		});
	});

	it("refuses an empty or malformed address", () => {
		refused("");
		refused("   ");
		refused("not a url");
	});

	it("refuses a scheme other than https", () => {
		refused("ftp://api.example.com");
		refused("http://api.example.com");
	});

	it("refuses an address with credentials in it", () => {
		refused("https://user:secret@api.example.com");
	});

	it.each([
		"https://localhost/v1",
		"https://app.localhost/v1",
		"https://127.0.0.1/v1",
		"https://10.1.2.3/v1",
		"https://172.16.0.1/v1",
		"https://172.31.255.255/v1",
		"https://192.168.1.1/v1",
		"https://169.254.169.254/latest/meta-data",
		"https://100.64.0.1/v1",
		"https://0.0.0.0/v1",
		"https://224.0.0.1/v1",
		"https://[::1]/v1",
		"https://[fd00::1]/v1",
		"https://[fe80::1]/v1",
		"https://[::ffff:7f00:1]/v1",
		"https://intranet/v1",
		"https://build.internal/v1",
		"https://printer.local/v1",
	])(
		"refuses %s, which points at the server or a private network",
		(address) => {
			refused(address);
		},
	);

	it("says when the address parser rewrote a disguised loopback", () => {
		const verdict = refused("https://2130706433/v1");
		expect(verdict?.rewritten).toBe("127.0.0.1");
	});

	it("does not refuse the public neighbours of a private range", () => {
		expect(checkEndpoint("https://172.32.0.1/v1").ok).toBe(true);
		expect(checkEndpoint("https://11.0.0.1/v1").ok).toBe(true);
	});
});
