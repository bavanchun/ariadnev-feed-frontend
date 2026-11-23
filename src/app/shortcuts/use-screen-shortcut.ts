import { type RefObject, useEffect, useId, useRef } from "react";
import { isEditable, pending } from "./dispatcher";
import { registerShortcut } from "./registry";
import { getSingleKey, useSingleKey } from "./single-key";

type Options = {
	/** Lists the shortcut in the help dialog. */
	description: () => string;
	/** The element the shortcut belongs to; it receives `aria-keyshortcuts` while it is on. */
	target?: RefObject<HTMLElement | null>;
	/** Turns the shortcut off while a condition fails, such as a closed tab. */
	enabled?: boolean;
};

/**
 * A single-key shortcut that exists while a screen is open. It follows the same rules as the
 * app's own: it does nothing when single-key shortcuts are off, while a `g` sequence waits, in
 * a field, with a modifier held or while a dialog is open. It lists itself in the help and puts
 * `aria-keyshortcuts` on its element, and takes both away when it stops being active.
 */
export function useScreenShortcut(
	key: string,
	handler: (event: KeyboardEvent) => void,
	{ description, target, enabled = true }: Options,
): void {
	const id = useId();
	const on = useSingleKey();
	const latest = useRef(handler);
	latest.current = handler;
	const describe = useRef(description);
	describe.current = description;

	useEffect(() => {
		if (!enabled) return;
		const forget = registerShortcut({
			id: `screen:${id}`,
			keys: [key],
			single: true,
			scope: "screen",
			description: () => describe.current(),
		});
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key !== key) return;
			if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing)
				return;
			if (!getSingleKey() || pending() || event.defaultPrevented) return;
			if (isEditable(event.target)) return;
			if (document.querySelector('[role="dialog"], [role="alertdialog"]'))
				return;
			latest.current(event);
		};
		window.addEventListener("keydown", onKeyDown);
		return () => {
			forget();
			window.removeEventListener("keydown", onKeyDown);
		};
	}, [key, enabled, id]);

	useEffect(() => {
		const element = target?.current;
		if (!element || !enabled || !on) return;
		element.setAttribute("aria-keyshortcuts", key);
		return () => element.removeAttribute("aria-keyshortcuts");
	}, [target, key, enabled, on]);
}
