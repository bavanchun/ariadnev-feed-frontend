import { useLocation } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";
import { helpControl, paletteControl } from "#/app/palette-control";
import { findRoute } from "#/app/route-manifest";
import { useFocusReturn } from "#/components/ui/overlays/focus-return";
import { rememberRecent } from "./recent";

const loadOverlays = () => import("./palette-overlays");
const PaletteOverlays = lazy(loadOverlays);

/** Every screen a visitor opens counts as recent, except steps of a flow and sign-in pages. */
function useRememberPages(): void {
	const { pathname } = useLocation();
	useEffect(() => {
		const route = findRoute(pathname);
		if (
			route &&
			!route.flowInternal &&
			!route.path.includes("$") &&
			route.access !== "guest-only"
		) {
			rememberRecent({ type: "page", id: route.id });
		}
	}, [pathname]);
}

/**
 * Fetches the dialogs' code at the visitor's first sign of activity, so it is usually there before
 * the palette is asked for, and never during the first load of a page.
 */
function usePreloadOnActivity(): void {
	useEffect(() => {
		const events = ["pointermove", "pointerdown", "keydown", "touchstart"];
		const preload = () => {
			for (const name of events) window.removeEventListener(name, preload);
			void loadOverlays();
		};
		for (const name of events) {
			window.addEventListener(name, preload, { passive: true });
		}
		return () => {
			for (const name of events) window.removeEventListener(name, preload);
		};
	}, []);
}

/**
 * Mounts the command palette and the shortcuts help once either is first opened, and keeps the two
 * from stacking: opening the palette closes the help. What had focus is noted here, at the moment
 * a control opens, because the dialogs may still be loading then.
 */
export function PaletteRoot() {
	const [mounted, setMounted] = useState(false);
	const paletteFocus = useFocusReturn();
	const helpFocus = useFocusReturn();
	const { capture: capturePalette } = paletteFocus;
	const { capture: captureHelp } = helpFocus;
	useRememberPages();
	usePreloadOnActivity();

	useEffect(() => {
		const offPalette = paletteControl.subscribe(() => {
			if (!paletteControl.isOpen()) return;
			capturePalette();
			helpControl.close();
			setMounted(true);
		});
		const offHelp = helpControl.subscribe(() => {
			if (!helpControl.isOpen()) return;
			captureHelp();
			setMounted(true);
		});
		return () => {
			offPalette();
			offHelp();
		};
	}, [capturePalette, captureHelp]);

	if (!mounted) return null;
	return (
		<Suspense fallback={null}>
			<PaletteOverlays paletteFocus={paletteFocus} helpFocus={helpFocus} />
		</Suspense>
	);
}
