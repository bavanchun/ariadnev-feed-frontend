import { useSyncExternalStore } from "react";
import { Button } from "#/components/ui/actions";
import { Dialog } from "#/components/ui/overlays/dialog";
import { m } from "#/i18n/paraglide/messages.js";
import {
	closeInstallInstructions,
	installInstructionsOpen,
	subscribeInstall,
} from "./install-store";
import "./pwa.css";

/** How to add the app on Safari for iPhone and iPad, shown only when the visitor asked for it. */
export function IosInstallDialog() {
	const open = useSyncExternalStore(
		subscribeInstall,
		installInstructionsOpen,
		() => false,
	);
	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				if (!next) closeInstallInstructions();
			}}
			size="sm"
			title={m.pwa_ios_title()}
			description={m.pwa_ios_text()}
			actions={
				<Button variant="primary" onClick={closeInstallInstructions}>
					{m.pwa_ios_done()}
				</Button>
			}
		>
			<ol className="pwa-steps">
				<li>{m.pwa_ios_step_share()}</li>
				<li>{m.pwa_ios_step_add()}</li>
				<li>{m.pwa_ios_step_confirm()}</li>
			</ol>
		</Dialog>
	);
}
