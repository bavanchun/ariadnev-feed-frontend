import { useSyncExternalStore } from "react";
import { canInstall, runInstall, subscribeInstall } from "./install-store";

/** The install action, or null while the browser has nothing to offer (and on the server). */
export function useInstallAction(): (() => void) | null {
	const available = useSyncExternalStore(
		subscribeInstall,
		canInstall,
		() => false,
	);
	return available ? () => void runInstall() : null;
}
