import { type ReactNode, useEffect } from "react";
import { ToastProvider } from "#/components/ui/feedback/toast";
import { LayerHostProvider } from "#/components/ui/overlays/layer-host";
import { TooltipProvider } from "#/components/ui/overlays/tooltip";
import { PaletteRoot } from "#/features/palette/palette-root";
import { PwaRegistration } from "#/pwa/pwa-registration";
import { RouteFocus } from "./focus/route-focus";
import { ShortcutsProvider } from "./shortcuts/shortcuts-provider";

/**
 * Marks <html> once React has attached to the server-rendered page. A control that exists in
 * the HTML does nothing before this point, so tests wait for the marker before they click.
 */
function HydrationMarker() {
	useEffect(() => {
		document.documentElement.dataset.hydrated = "true";
	}, []);
	return null;
}

/**
 * What every screen shares, mounted once in the root route: the shared tooltip delay, the toasts and the
 * host that keeps popups reachable inside dialogs, the keyboard shortcuts, the focus and title
 * announcements after navigation, and the hydration marker. Later pieces (the palette, the
 * offline notice) add one line here each.
 */
export function AppProviders({ children }: { children: ReactNode }) {
	return (
		<LayerHostProvider>
			<TooltipProvider>
				<ToastProvider>
					{children}
					<ShortcutsProvider />
					<PaletteRoot />
					<RouteFocus />
					<PwaRegistration />
					<HydrationMarker />
				</ToastProvider>
			</TooltipProvider>
		</LayerHostProvider>
	);
}
