import type { ReactNode } from "react";
import { ToastProvider } from "../feedback/toast";
import { ConfirmProvider } from "./confirm";
import { LayerHostProvider } from "./layer-host";
import { TooltipProvider } from "./tooltip";

/**
 * Everything the layers need, once, near the root: the host that tracks open modals, the shared
 * tooltip delay, the toasts and the confirm dialog. Menus, popovers, tooltips and toasts read the
 * host to portal into the topmost open dialog or sheet.
 */
export function OverlayProvider({ children }: { children: ReactNode }) {
	return (
		<LayerHostProvider>
			<TooltipProvider>
				<ToastProvider>
					<ConfirmProvider>{children}</ConfirmProvider>
				</ToastProvider>
			</TooltipProvider>
		</LayerHostProvider>
	);
}
