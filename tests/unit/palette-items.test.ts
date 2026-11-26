import { describe, expect, it } from "vitest";
import type { Command } from "#/features/palette/command";
import { buildPaletteGroups } from "#/features/palette/palette-items";
import { matchText, normalize, splitByHits } from "#/features/palette/search";

const guest = null;
const member = { roles: [] };
const admin = { roles: ["admin"] };

// The unit tests run in plain Node, where the message functions do not exist, so the page names
// and the commands are given here the way the palette gets them in the app.
const titles: Record<string, string> = {
	welcome: "Chào mừng",
	"sign-in": "Đăng nhập",
	home: "Trang chủ",
	rankings: "Xếp hạng tăng trưởng",
	feed: "Tin công nghệ",
	digest: "Bản tin hằng ngày",
	saved: "Repo đã lưu",
	collections: "Bộ sưu tập",
	admin: "Tổng quan quản trị",
	kit: "Bộ giao diện",
};

const command = (
	id: string,
	label: string,
	rest: Partial<Command> = {},
): Command => ({
	id,
	label: () => label,
	keywords: () => id,
	icon: "sun",
	access: "any",
	run: () => {},
	...rest,
});

const commands: Command[] = [
	command("theme", "Đổi giao diện sáng hoặc tối"),
	command("locale", "Đổi ngôn ngữ sang tiếng Anh"),
	command("help", "Xem phím tắt"),
	command("motion", "Bật hoặc tắt giảm chuyển động"),
	command("sign-in", "Đăng nhập", { access: "guest-only" }),
	command("sign-out", "Đăng xuất", { access: "member" }),
];

const base = {
	query: "",
	pathname: "/kit",
	commands,
	recent: [],
	singleKey: true,
	pageTitle: (route: { id: string }) => titles[route.id] ?? route.id,
};

const ids = (groups: ReturnType<typeof buildPaletteGroups>, name: string) =>
	groups.find((group) => group.value === name)?.items.map((item) => item.id);

describe("search", () => {
	it("ignores case and diacritics, including đ", () => {
		expect(normalize("Đăng Nhập — Bản tin")).toBe("dang nhap — ban tin");
	});

	it("finds a Vietnamese label from a query without diacritics", () => {
		expect(matchText("dang nhap", "Đăng nhập")?.hits).toEqual([
			0, 1, 2, 3, 4, 5, 6, 7, 8,
		]);
	});

	it("scores the start of a word above the middle of one", () => {
		const start = matchText("rank", "Rankings");
		const middle = matchText("king", "Rankings");
		expect(start && middle && start.score > middle.score).toBe(true);
	});

	it("matches letters in order only for a query of three letters or more", () => {
		expect(matchText("rk", "Rankings")).toBeNull();
		expect(matchText("rks", "Rankings")).not.toBeNull();
		expect(matchText("zzz", "Rankings")).toBeNull();
	});

	it("splits a label into marked and plain runs", () => {
		expect(splitByHits("Feed", [0, 1])).toEqual([
			{ text: "Fe", hit: true },
			{ text: "ed", hit: false },
		]);
	});
});

describe("palette groups", () => {
	it("starts a guest with the public pages, the core commands and the kit", () => {
		const groups = buildPaletteGroups({ ...base, viewer: guest });
		expect(ids(groups, "recent")).toBeUndefined();
		expect(ids(groups, "pages")).toEqual([
			"welcome",
			"rankings",
			"feed",
			"digest",
			"sign-in",
		]);
		expect(ids(groups, "commands")).toEqual([
			"theme",
			"locale",
			"help",
			"motion",
		]);
		expect(ids(groups, "kit")).toEqual(["kit"]);
	});

	it("never lists member or admin pages to a guest, even when searched for", () => {
		const groups = buildPaletteGroups({
			...base,
			viewer: guest,
			query: "saved",
		});
		expect(ids(groups, "pages") ?? []).not.toContain("saved");
		const all = buildPaletteGroups({ ...base, viewer: guest, query: "a" });
		const listed = all.flatMap((group) => group.items.map((item) => item.id));
		expect(listed).not.toContain("admin");
		expect(listed).not.toContain("home");
	});

	it("starts a member with member pages and hides guest-only ones", () => {
		const groups = buildPaletteGroups({ ...base, viewer: member });
		expect(ids(groups, "pages")).toEqual([
			"home",
			"rankings",
			"feed",
			"digest",
			"saved",
			"collections",
		]);
		const typed = buildPaletteGroups({
			...base,
			viewer: member,
			query: "dang nhap",
		});
		const listed = typed.flatMap((group) => group.items.map((item) => item.id));
		expect(listed).not.toContain("sign-in");
	});

	it("offers admin pages only to an admin", () => {
		const forAdmin = buildPaletteGroups({
			...base,
			viewer: admin,
			query: "quan tri",
		});
		expect(ids(forAdmin, "pages")).toContain("admin");
		const forMember = buildPaletteGroups({
			...base,
			viewer: member,
			query: "quan tri",
		});
		expect(ids(forMember, "pages") ?? []).not.toContain("admin");
	});

	it("never lists flow steps or pages that need parameters", () => {
		const groups = buildPaletteGroups({ ...base, viewer: guest, query: "e" });
		const listed = groups.flatMap((group) =>
			group.items.map((item) => item.id),
		);
		for (const hidden of ["check-email", "reset-password", "forgot-password"]) {
			expect(listed).not.toContain(hidden);
		}
		expect(listed).not.toContain("repo");
		expect(listed).not.toContain("feed-item");
	});

	it("finds a Vietnamese label from a query typed without diacritics", () => {
		const groups = buildPaletteGroups({
			...base,
			viewer: guest,
			query: "dang nhap",
		});
		const found = groups.flatMap((group) => group.items);
		expect(found.some((item) => item.id === "sign-in")).toBe(true);
	});

	it("lists recent entries first, skips the open page and keeps five", () => {
		const groups = buildPaletteGroups({
			...base,
			viewer: guest,
			pathname: "/feed",
			recent: [
				{ type: "page", id: "feed" },
				{ type: "page", id: "digest" },
				{ type: "command", id: "theme" },
				{ type: "page", id: "rankings" },
				{ type: "page", id: "welcome" },
				{ type: "page", id: "sign-in" },
				{ type: "page", id: "kit" },
			],
		});
		expect(ids(groups, "recent")).toEqual([
			"digest",
			"theme",
			"rankings",
			"welcome",
			"sign-in",
		]);
		expect(ids(groups, "pages") ?? []).not.toContain("digest");
		expect(ids(groups, "commands") ?? []).not.toContain("theme");
	});

	it("lists a command only while its available check passes", () => {
		const gated = (available: () => boolean) =>
			buildPaletteGroups({
				...base,
				viewer: member,
				query: "install",
				commands: [
					...commands,
					command("install", "Cài đặt ứng dụng", { available }),
				],
			});
		expect(
			ids(
				gated(() => true),
				"commands",
			),
		).toContain("install");
		expect(
			ids(
				gated(() => false),
				"commands",
			) ?? [],
		).not.toContain("install");
	});

	it("drops a remembered command the visitor may no longer use", () => {
		const groups = buildPaletteGroups({
			...base,
			viewer: member,
			recent: [{ type: "command", id: "sign-in" }],
		});
		expect(ids(groups, "recent")).toBeUndefined();
	});

	it("shows a command's shortcut only while single-key shortcuts are on", () => {
		const extra: Command = {
			id: "go-top",
			label: () => "Top",
			keywords: () => "top",
			icon: "arrow-up",
			access: "any",
			shortcut: ["t"],
			run: () => {},
		};
		const on = buildPaletteGroups({
			...base,
			viewer: guest,
			commands: [extra],
			query: "top",
		});
		expect(on[0]?.items[0]?.shortcut).toEqual(["t"]);
		const off = buildPaletteGroups({
			...base,
			viewer: guest,
			commands: [extra],
			query: "top",
			singleKey: false,
		});
		expect(off[0]?.items[0]?.shortcut).toBeUndefined();
	});

	it("lists a pages command under Pages once a query is typed", () => {
		const view: Command = {
			id: "rank-week",
			label: () => "Weekly ranking",
			keywords: () => "rankings week",
			icon: "trending-up",
			access: "any",
			group: "pages",
			run: () => {},
		};
		const groups = buildPaletteGroups({
			...base,
			viewer: guest,
			commands: [view],
			query: "weekly",
		});
		expect(ids(groups, "pages")).toEqual(["rank-week"]);
		expect(
			ids(
				buildPaletteGroups({ ...base, viewer: guest, commands: [view] }),
				"pages",
			),
		).not.toContain("rank-week");
	});

	it("leaves a query with no match with no groups", () => {
		expect(
			buildPaletteGroups({ ...base, viewer: guest, query: "qqqqqq" }),
		).toEqual([]);
	});
});
