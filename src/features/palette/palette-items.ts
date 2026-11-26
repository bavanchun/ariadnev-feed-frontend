import { isAdmin, isMember, type Viewer } from "#/app/access";
import {
	type Access,
	findRoute,
	type RouteEntry,
	routeManifest,
} from "#/app/route-manifest";
import type { IconName } from "#/components/icon/icon-names";
import type { Command, CommandContext } from "./command";
import type { RecentEntry } from "./recent";
import { matchText, normalize } from "./search";

export type PaletteItem = {
	/** Unique across the list, and what Base UI tracks as the item's value. */
	value: string;
	kind: "page" | "command";
	id: string;
	label: string;
	/** A quieter second line; pages show their path. */
	sub?: string;
	icon: IconName;
	/** The letters of the label a query matched. */
	hits: readonly number[];
	shortcut?: readonly string[];
	run: (context: CommandContext) => void;
};

export type PaletteGroupName = "recent" | "pages" | "commands" | "kit";

export type PaletteGroup = { value: PaletteGroupName; items: PaletteItem[] };

export type PaletteInput = {
	query: string;
	viewer: Viewer;
	/** The pathname the palette opened over. */
	pathname: string;
	commands: readonly Command[];
	recent: readonly RecentEntry[];
	singleKey: boolean;
	/** The name a page is listed under, in the visitor's language. */
	pageTitle: (route: RouteEntry) => string;
};

/** Pages the empty palette starts with, per kind of visitor. */
const startPages = {
	guest: ["welcome", "rankings", "feed", "digest", "sign-in"],
	member: ["home", "rankings", "feed", "digest", "saved", "collections"],
	admin: ["home", "rankings", "feed", "digest", "saved", "admin"],
} as const;

/** Commands the empty palette starts with, in this order, when the visitor may use them. */
const startCommands = ["theme", "locale", "help", "motion", "sign-out"];

const recentLimit = 5;
const resultLimits = { pages: 5, commands: 5, kit: 2 } as const;

function allowed(access: Access, viewer: Viewer): boolean {
	if (access === "member") return isMember(viewer);
	if (access === "admin") return isAdmin(viewer);
	if (access === "guest-only") return !isMember(viewer);
	return true;
}

/**
 * True when the palette may list a route for this visitor: not a step inside a flow, not a path
 * that needs parameters, and only for the people the route guard lets in. The landing page is
 * for guests; a member's way home is the home screen.
 */
function listable(route: RouteEntry, viewer: Viewer): boolean {
	if (route.flowInternal || route.path.includes("$")) return false;
	if (route.id === "welcome" && isMember(viewer)) return false;
	return allowed(route.access, viewer);
}

function commandItem(
	command: Command,
	hits: readonly number[],
	singleKey: boolean,
): PaletteItem {
	return {
		value: `command:${command.id}`,
		kind: "command",
		id: command.id,
		label: command.label(),
		icon: command.icon,
		hits,
		// A single-key hint is hidden while those shortcuts are off.
		shortcut: singleKey ? command.shortcut : undefined,
		run: command.run,
	};
}

function role(viewer: Viewer): keyof typeof startPages {
	if (isAdmin(viewer)) return "admin";
	return isMember(viewer) ? "member" : "guest";
}

/** Whether a route is the design kit, which the palette lists under its own heading. */
const isKit = (route: RouteEntry) => route.area === "kit";

type Scored = { item: PaletteItem; score: number };

/** Items that match the query, best first, each carrying the letters its label matched. */
function rank(
	query: string,
	entries: readonly { item: PaletteItem; keywords?: string }[],
	limit: number,
): Scored[] {
	return entries
		.flatMap(({ item, keywords }) => {
			const byLabel = matchText(query, item.label);
			const other = byLabel
				? null
				: matchText(query, `${keywords ?? ""} ${item.sub ?? ""}`);
			const score = byLabel ? byLabel.score : other ? other.score * 0.6 : null;
			return score === null
				? []
				: [{ item: { ...item, hits: byLabel?.hits ?? [] }, score }];
		})
		.sort((a, b) => b.score - a.score)
		.slice(0, limit);
}

/**
 * The groups the palette shows, in order. With no query: Recent (the last five pages or commands,
 * not the one already open), the main pages for this visitor, the core commands and the kit.
 * With a query: every group filtered, accent-insensitively, the best-matching group first and
 * the kit last. Empty groups are left out.
 */
export function buildPaletteGroups(input: PaletteInput): PaletteGroup[] {
	const { viewer, pathname, commands, singleKey } = input;
	const query = normalize(input.query.trim());
	const here = findRoute(pathname)?.id;
	const pages = routeManifest.filter((route) => listable(route, viewer));
	const mainPages = pages.filter((route) => !isKit(route));
	const kitPages = pages.filter(isKit);
	const usable = commands.filter(
		(command) =>
			allowed(command.access, viewer) && (command.available?.() ?? true),
	);
	const asCommand = (command: Command) => commandItem(command, [], singleKey);
	const pageItem = (route: RouteEntry): PaletteItem => ({
		value: `page:${route.id}`,
		kind: "page",
		id: route.id,
		label: input.pageTitle(route),
		sub: route.path,
		icon: route.icon,
		hits: [],
		run: ({ navigate }) => navigate(route.path),
	});

	if (!query) {
		const recent = input.recent
			.flatMap((entry): PaletteItem[] => {
				if (entry.type === "page") {
					const route = pages.find((page) => page.id === entry.id);
					return route && route.id !== here ? [pageItem(route)] : [];
				}
				const command = usable.find((item) => item.id === entry.id);
				return command ? [asCommand(command)] : [];
			})
			.filter(
				(item, index, all) =>
					all.findIndex((other) => other.value === item.value) === index,
			)
			.slice(0, recentLimit);
		const seen = new Set(recent.map((item) => item.value));
		const start = startPages[role(viewer)]
			.map((id) => mainPages.find((route) => route.id === id))
			.flatMap((route) =>
				route && route.id !== here && !seen.has(`page:${route.id}`)
					? [pageItem(route)]
					: [],
			);
		const core = startCommands
			.map((id) => usable.find((command) => command.id === id))
			.flatMap((command) =>
				command && !seen.has(`command:${command.id}`)
					? [asCommand(command)]
					: [],
			)
			.slice(0, 5);
		const kit = kitPages
			.filter((route) => !seen.has(`page:${route.id}`))
			.map((route) => pageItem(route));
		return nonEmpty([
			{ value: "recent", items: recent },
			{ value: "pages", items: start },
			{ value: "commands", items: core },
			{ value: "kit", items: kit },
		]);
	}

	const pageHits = rank(
		query,
		[
			...mainPages.map((route) => ({ item: pageItem(route) })),
			...usable
				.filter((command) => command.group === "pages")
				.map((command) => ({
					item: asCommand(command),
					keywords: command.keywords(),
				})),
		],
		resultLimits.pages,
	);
	const commandHits = rank(
		query,
		usable
			.filter((command) => command.group !== "pages")
			.map((command) => ({
				item: asCommand(command),
				keywords: command.keywords(),
			})),
		resultLimits.commands,
	);
	const kitHits = rank(
		query,
		kitPages.map((route) => ({ item: pageItem(route) })),
		resultLimits.kit,
	);
	const ranked: [PaletteGroupName, Scored[]][] = [
		["pages", pageHits],
		["commands", commandHits],
	];
	const byTopScore = ranked
		.sort((a, b) => (b[1][0]?.score ?? -1) - (a[1][0]?.score ?? -1))
		.map(([value, hits]) => ({ value, items: hits.map((hit) => hit.item) }));
	return nonEmpty([
		...byTopScore,
		{ value: "kit", items: kitHits.map((hit) => hit.item) },
	]);
}

function nonEmpty(groups: PaletteGroup[]): PaletteGroup[] {
	return groups.filter((group) => group.items.length > 0);
}
