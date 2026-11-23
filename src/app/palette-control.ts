import { useSyncExternalStore } from "react";

type Listener = () => void;

/** A tiny open/closed store; the dialog it controls is built elsewhere and reads it. */
export type OpenControl = {
	open: () => void;
	close: () => void;
	toggle: () => void;
	isOpen: () => boolean;
	subscribe: (listener: Listener) => () => void;
};

function createOpenControl(): OpenControl {
	let open = false;
	const listeners = new Set<Listener>();
	const set = (next: boolean) => {
		if (open === next) return;
		open = next;
		for (const listener of listeners) listener();
	};
	return {
		open: () => set(true),
		close: () => set(false),
		toggle: () => set(!open),
		isOpen: () => open,
		subscribe: (listener) => {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
	};
}

type PaletteControl = Omit<OpenControl, "open"> & {
	/** Opens the palette, with an initial query when the caller has one (the 404 offers a search). */
	open: (query?: string) => void;
	/** The query the palette was last opened with; empty when none. */
	query: () => string;
};

function createPaletteControl(): PaletteControl {
	const control = createOpenControl();
	let query = "";
	return {
		...control,
		open: (initial = "") => {
			query = initial;
			control.open();
		},
		query: () => query,
	};
}

/** Whether the command palette is open. The top bar and the shortcuts write; the palette reads. */
export const paletteControl = createPaletteControl();

/** Whether the shortcut help is open. The `?` key writes; the help dialog reads. */
export const helpControl = createOpenControl();

/** Re-renders when the control opens or closes. */
export function useOpenState(
	control: Pick<OpenControl, "subscribe" | "isOpen">,
): boolean {
	return useSyncExternalStore(control.subscribe, control.isOpen, () => false);
}
