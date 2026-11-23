import { getSingleKey, onSingleKeyChange } from "./single-key";

/** How long a `g` waits for its second key. */
export const sequenceWindowMs = 1200;

/** The second key of a `g` sequence and where it goes. */
export const goTargets = {
	h: "/home",
	r: "/rankings",
	f: "/feed",
	d: "/digest",
	s: "/search",
} as const;

let sequenceStartedAt = 0;
// The key event that ended a sequence, while it is being dispatched.
let ended: KeyboardEvent | null = null;

/**
 * True while a `g` sequence waits for its second key, and while that second key is being
 * dispatched. A screen's single-key handler returns without acting when this is true, so the
 * `f` of `g f` never also acts as a screen key.
 */
export function pending(): boolean {
	return (
		ended !== null ||
		(sequenceStartedAt > 0 && Date.now() - sequenceStartedAt < sequenceWindowMs)
	);
}

/** True when the key event comes from somewhere the visitor types. */
export function isEditable(target: EventTarget | null): boolean {
	if (!(target instanceof Element)) return false;
	if (target.closest("input, textarea, select")) return true;
	const editable = target.closest("[contenteditable]");
	return (
		editable !== null && editable.getAttribute("contenteditable") !== "false"
	);
}

function modalOpen(): boolean {
	return (
		document.querySelector('[role="dialog"], [role="alertdialog"]') !== null
	);
}

export type DispatcherActions = {
	navigate: (path: string) => void;
	openPalette: () => void;
	openHelp: () => void;
};

/**
 * Installs the one keydown listener for the whole app, in the capture phase so it runs before any
 * screen handler. It ignores events from inputs, textareas, selects and editable content, and
 * keeps out of the way of open dialogs. Cmd/Ctrl+K always opens the palette; every other key here
 * is a single-character shortcut and obeys the setting. Returns the function that removes it.
 */
export function installDispatcher(actions: DispatcherActions): () => void {
	const onKeyDown = (event: KeyboardEvent) => {
		if (typeof event.key !== "string" || event.isComposing) return;

		const modifier = event.metaKey || event.ctrlKey;
		if (modifier && event.key.toLowerCase() === "k" && !event.altKey) {
			event.preventDefault();
			actions.openPalette();
			return;
		}
		if (modifier || event.altKey || !getSingleKey()) return;
		if (isEditable(event.target) || modalOpen()) return;

		const waiting =
			sequenceStartedAt > 0 &&
			Date.now() - sequenceStartedAt < sequenceWindowMs;
		// Shift and other modifier presses leave a sequence waiting; any other named key ends it.
		if (event.key.length !== 1) {
			if (waiting && !/^(Shift|CapsLock)$/.test(event.key))
				sequenceStartedAt = 0;
			return;
		}
		if (waiting && event.key !== "/" && event.key !== "?") {
			sequenceStartedAt = 0;
			ended = event;
			setTimeout(() => {
				if (ended === event) ended = null;
			}, 0);
			const target =
				goTargets[event.key.toLowerCase() as keyof typeof goTargets];
			if (target) {
				// A completed sequence never reaches the page.
				event.preventDefault();
				event.stopImmediatePropagation();
				actions.navigate(target);
			}
			return;
		}
		sequenceStartedAt =
			(event.key === "g" || event.key === "G") && !event.repeat
				? Date.now()
				: 0;
		if (event.key === "/") {
			event.preventDefault();
			actions.openPalette();
		} else if (event.key === "?") {
			event.preventDefault();
			actions.openHelp();
		}
	};
	window.addEventListener("keydown", onKeyDown, true);
	// Turning the setting off cancels a sequence that is waiting.
	const offSetting = onSingleKeyChange(() => {
		sequenceStartedAt = 0;
	});
	return () => {
		window.removeEventListener("keydown", onKeyDown, true);
		offSetting();
	};
}
