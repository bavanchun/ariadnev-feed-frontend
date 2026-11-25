// The address check the custom endpoint field runs while the member types. It mirrors the rules the
// server applies (and repeats after name resolution): https only, no credentials in the URL, and no
// address that points back at the server, a private network or a cloud metadata service.

import { m } from "#/i18n/paraglide/messages.js";

type Reason =
	| "loopback"
	| "private"
	| "link_local"
	| "metadata"
	| "this_net"
	| "cgnat"
	| "doc"
	| "multicast"
	| "reserved";

const ranges: [base: string, bits: number, reason: Reason][] = [
	["0.0.0.0", 8, "this_net"],
	["127.0.0.0", 8, "loopback"],
	["10.0.0.0", 8, "private"],
	["172.16.0.0", 12, "private"],
	["192.168.0.0", 16, "private"],
	["169.254.0.0", 16, "link_local"],
	["100.64.0.0", 10, "cgnat"],
	["192.0.2.0", 24, "doc"],
	["198.51.100.0", 24, "doc"],
	["203.0.113.0", 24, "doc"],
	["224.0.0.0", 4, "multicast"],
	["240.0.0.0", 4, "reserved"],
];

const toNumber = (parts: number[]) =>
	(((parts[0] ?? 0) << 24) >>> 0) +
	((parts[1] ?? 0) << 16) +
	((parts[2] ?? 0) << 8) +
	(parts[3] ?? 0);

function ipv4Block(address: string): { reason: Reason; range: string } | null {
	const parts = address.split(".").map(Number);
	if (parts.length !== 4 || parts.some((part) => !(part >= 0 && part <= 255))) {
		return null;
	}
	if (address === "169.254.169.254") {
		return { reason: "metadata", range: address };
	}
	const ip = toNumber(parts);
	for (const [base, bits, reason] of ranges) {
		const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
		const start = toNumber(base.split(".").map(Number));
		if ((ip & mask) >>> 0 === (start & mask) >>> 0) {
			return { reason, range: `${base}/${bits}` };
		}
	}
	return null;
}

type Problem = {
	reason: Reason | "internal_name";
	host: string;
	range?: string;
};

function hostProblem(host: string): Problem | null {
	if (host.startsWith("[")) {
		const v6 = host.slice(1, -1);
		if (v6 === "::1" || v6 === "::") {
			return { reason: "loopback", host, range: "::1" };
		}
		const mapped = v6.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
		if (mapped) {
			const high = Number.parseInt(mapped[1] ?? "0", 16);
			const low = Number.parseInt(mapped[2] ?? "0", 16);
			const v4 = [high >> 8, high & 255, low >> 8, low & 255].join(".");
			const block = ipv4Block(v4);
			if (block) return { reason: block.reason, host: v4, range: block.range };
		}
		if (/^f[cd]/.test(v6)) {
			return { reason: "private", host, range: "fc00::/7" };
		}
		if (/^fe[89ab]/.test(v6)) {
			return { reason: "link_local", host, range: "fe80::/10" };
		}
		return null;
	}
	if (host === "localhost" || host.endsWith(".localhost")) {
		return { reason: "loopback", host, range: "localhost" };
	}
	if (/^[\d.]+$/.test(host)) {
		const block = ipv4Block(host);
		return block ? { reason: block.reason, host, range: block.range } : null;
	}
	if (
		/\.(local|internal|lan|intranet|home\.arpa)$/.test(host) ||
		!host.includes(".")
	) {
		return { reason: "internal_name", host };
	}
	return null;
}

const reasonText: Record<
	Reason | "internal_name",
	(p: { host: string; range: string }) => string
> = {
	loopback: m.account_ssrf_loopback,
	private: m.account_ssrf_private,
	link_local: m.account_ssrf_link_local,
	metadata: m.account_ssrf_metadata,
	this_net: m.account_ssrf_this_net,
	cgnat: m.account_ssrf_cgnat,
	doc: m.account_ssrf_doc,
	multicast: m.account_ssrf_multicast,
	reserved: m.account_ssrf_reserved,
	internal_name: m.account_ssrf_internal_name,
};

export type EndpointCheck =
	| { ok: true; host: string }
	| { ok: false; message: string; rewritten: string | null };

/** Judges an endpoint address and, when it is refused, says why in words. */
export function checkEndpoint(raw: string): EndpointCheck {
	const value = raw.trim();
	const refuse = (message: string, rewritten: string | null = null) => ({
		ok: false as const,
		message,
		rewritten,
	});
	if (!value) return refuse(m.account_ssrf_empty());
	let url: URL;
	try {
		url = new URL(value);
	} catch {
		return refuse(m.account_ssrf_invalid());
	}
	if (url.protocol !== "https:" && url.protocol !== "http:") {
		return refuse(
			m.account_ssrf_https({ scheme: url.protocol.replace(":", "") }),
		);
	}
	const host = url.hostname.toLowerCase();
	// The URL parser rewrites tricks such as https://2130706433/ to 127.0.0.1; the message says so.
	const rewritten = value.toLowerCase().includes(host) ? null : host;
	const problem = hostProblem(host);
	if (problem) {
		return refuse(
			reasonText[problem.reason]({
				host: problem.host,
				range: problem.range ?? "",
			}),
			rewritten,
		);
	}
	if (url.protocol !== "https:")
		return refuse(m.account_ssrf_https({ scheme: "http" }));
	if (url.username || url.password) return refuse(m.account_ssrf_credentials());
	return { ok: true, host };
}
