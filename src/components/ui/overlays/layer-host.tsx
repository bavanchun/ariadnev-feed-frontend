import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";

type LayerHost = {
	/** The topmost open modal layer, or null when none is open. */
	top: HTMLElement | null;
	/** Registers an open modal layer; returns the function that removes it. */
	register: (element: HTMLElement) => () => void;
};

/**
 * Makes everything under the body except the portal that holds `modal` inert. Base UI hides the
 * page behind a modal from assistive technology and sends focus back from its edge guards, but
 * that redirect waits one frame, and until then a Tab press would still reach the page. Inert
 * removes the page from the tab order altogether. It is lifted as soon as the modal starts
 * leaving, so focus can return to the trigger while the exit animation still runs. Returns the
 * function that undoes only what it changed.
 */
function makePageInert(modal: HTMLElement): () => void {
	const body = modal.ownerDocument.body;
	let keep: Element | null = modal;
	while (keep && keep.parentElement !== body) keep = keep.parentElement;
	const changed: Element[] = [];
	for (const child of body.children) {
		if (
			child === keep ||
			child.tagName === "SCRIPT" ||
			child.hasAttribute("inert")
		) {
			continue;
		}
		child.setAttribute("inert", "");
		changed.push(child);
	}
	const release = () => {
		observer.disconnect();
		for (const child of changed) child.removeAttribute("inert");
	};
	const observer = new MutationObserver(() => {
		if (modal.hasAttribute("data-ending-style")) release();
	});
	observer.observe(modal, {
		attributes: true,
		attributeFilter: ["data-ending-style"],
	});
	return release;
}

const LayerHostContext = createContext<LayerHost | null>(null);

/**
 * Tracks the open modal layers (dialogs and sheets). A modal makes everything outside it inert,
 * so a menu, popover, tooltip or toast opened from inside it would be unreachable if it were
 * mounted in the page body. They portal into the topmost modal instead, so they stay clickable
 * and announced.
 */
export function LayerHostProvider({ children }: { children: ReactNode }) {
	const [stack, setStack] = useState<HTMLElement[]>([]);
	const register = useCallback((element: HTMLElement) => {
		setStack((current) => [...current, element]);
		return () =>
			setStack((current) => current.filter((item) => item !== element));
	}, []);
	const top = stack.at(-1) ?? null;
	useEffect(() => (top ? makePageInert(top) : undefined), [top]);
	const value = useMemo(() => ({ top, register }), [top, register]);
	return (
		<LayerHostContext.Provider value={value}>
			{children}
		</LayerHostContext.Provider>
	);
}

export function useLayerHost(): LayerHost {
	const host = useContext(LayerHostContext);
	if (!host) {
		throw new Error("Overlay components need an <OverlayProvider> above them.");
	}
	return host;
}

/** The element a menu, popover, tooltip or toast portals into; undefined means the body. */
export function useLayerContainer(): HTMLElement | undefined {
	return useLayerHost().top ?? undefined;
}

/** A ref callback for a modal popup: registers it as a host while it is mounted. */
export function useModalRef() {
	const { register } = useLayerHost();
	return useCallback(
		(element: HTMLElement | null) => (element ? register(element) : undefined),
		[register],
	);
}
