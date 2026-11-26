import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { m } from "#/i18n/paraglide/messages.js";
import { helpControl, paletteControl } from "../palette-control";
import { installDispatcher } from "./dispatcher";
import { registerShortcut } from "./registry";

/**
 * Starts the app's keyboard shortcuts: the one capture-phase listener and the list of global
 * shortcuts the help dialog shows. Renders nothing.
 */
export function ShortcutsProvider() {
	const router = useRouter();

	useEffect(
		() =>
			installDispatcher({
				navigate: (path) => {
					// The manifest knows paths the route tree may not hold yet; an unbuilt path shows the 404.
					void router.navigate({ to: path as "/" });
				},
				openPalette: () => paletteControl.open(),
				openHelp: () => helpControl.open(),
			}),
		[router],
	);

	useEffect(() => {
		const entries = [
			{
				id: "palette",
				keys: ["mod", "K"],
				single: false,
				description: m.common_shortcut_palette,
			},
			{
				id: "palette-slash",
				keys: ["/"],
				single: true,
				description: m.common_shortcut_palette,
			},
			{
				id: "help",
				keys: ["?"],
				single: true,
				description: m.common_shortcut_help,
			},
			{
				id: "go-home",
				keys: ["g", "h"],
				single: true,
				description: m.common_shortcut_go_home,
			},
			{
				id: "go-rankings",
				keys: ["g", "r"],
				single: true,
				description: m.common_shortcut_go_rankings,
			},
			{
				id: "go-feed",
				keys: ["g", "f"],
				single: true,
				description: m.common_shortcut_go_feed,
			},
			{
				id: "go-digest",
				keys: ["g", "d"],
				single: true,
				description: m.common_shortcut_go_digest,
			},
			{
				id: "go-search",
				keys: ["g", "s"],
				single: true,
				description: m.common_shortcut_go_search,
			},
		];
		const forgets = entries.map((entry) =>
			registerShortcut({ ...entry, id: `global:${entry.id}`, scope: "global" }),
		);
		return () => {
			for (const forget of forgets) forget();
		};
	}, []);

	return null;
}
