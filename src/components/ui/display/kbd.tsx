import { useEffect, useState } from "react";
import { Icon } from "#/components/icon/icon";
import "./display.css";

export type KbdKey = "up" | "down" | "enter" | "mod" | (string & {});

function ModKey() {
	// The server cannot know the platform, so the first paint is the same everywhere.
	const [mac, setMac] = useState(false);
	useEffect(() => {
		setMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent));
	}, []);
	return <>{mac ? "⌘" : "Ctrl"}</>;
}

function Cap({ name }: { name: KbdKey }) {
	if (name === "up") return <Icon name="arrow-up" size={11} />;
	if (name === "down") return <Icon name="arrow-down" size={11} />;
	if (name === "enter") return <Icon name="corner-down-left" size={11} />;
	if (name === "mod") return <ModKey />;
	return <>{name}</>;
}

/** One key cap. */
export function Kbd({ children }: { children: string }) {
	return <kbd className="kbd">{children}</kbd>;
}

/** A shortcut: its keys in order, each on its own cap. */
export function KbdCombo({ keys }: { keys: KbdKey[] }) {
	return (
		<span className="kbd-combo">
			{keys.map((key) => (
				<kbd key={key} className="kbd">
					<Cap name={key} />
				</kbd>
			))}
		</span>
	);
}
