import type { Access } from "#/app/route-manifest";
import type { IconName } from "#/components/icon/icon-names";

/** What a command can use when it runs: where to go and where the visitor is now. */
export type CommandContext = {
	navigate: (href: string) => void;
	/** The path and query of the screen the palette opened over. */
	location: string;
	/** Tells the visitor what a command did, in a toast. */
	notify: (message: string) => void;
};

/** Under which heading a command is listed once a query is typed. */
export type CommandGroup = "commands" | "pages";

/**
 * One thing the palette can do. Screens add theirs in `src/features/<area>/commands.ts` by
 * exporting `commands`; the palette collects every such file.
 */
export type Command = {
	id: string;
	/** The visible name: a message function, so it follows the language. */
	label: () => string;
	/** Words that find the command, in both languages, written without diacritics. */
	keywords: () => string;
	icon: IconName;
	/** Who sees it; the palette applies the same rules as the route guards. */
	access: Access;
	/**
	 * `commands` (the default) lists it under Commands. `pages` lists it under Pages when a query
	 * is typed, for a command that opens a view of a screen rather than doing something.
	 */
	group?: CommandGroup;
	/** The keys that run it from anywhere, shown as a hint while single-key shortcuts are on. */
	shortcut?: readonly string[];
	/** When given, the command is listed only while this returns true (a prompt the browser has offered, for one). */
	available?: () => boolean;
	run: (context: CommandContext) => void;
};
