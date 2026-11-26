import type { Command } from "./command";

// Every `src/features/<area>/commands.ts`, this feature's own included, so a screen adds its
// commands by adding a file and no list is shared between phases.
const modules = import.meta.glob<{ commands?: readonly Command[] }>(
	"../*/commands.ts",
	{ eager: true },
);

/** All commands from every area, in the order of the files, without repeats of an id. */
export function collectCommands(): readonly Command[] {
	const byId = new Map<string, Command>();
	for (const module of Object.values(modules)) {
		for (const command of module.commands ?? []) byId.set(command.id, command);
	}
	return [...byId.values()];
}
