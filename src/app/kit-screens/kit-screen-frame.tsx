import { type ReactNode, useEffect } from "react";
import { Banner } from "#/components/ui/feedback/banner";
import { m } from "#/i18n/paraglide/messages.js";
import { BareFrame } from "../layouts/bare-frame";
import { ShellFrame } from "../layouts/shell-frame";
import type { LayoutName } from "../route-manifest";
import { PinnedClock } from "./pinned-clock";

/**
 * Marks the screen region `data-screen-ready` once the screen inside it has mounted in the
 * browser. A kit screen loads lazily, and its stylesheet arrives with it, so the region can hold
 * server-rendered markup without its styles until then. Rendered next to the screen inside the
 * same Suspense boundary, so its effect runs only after the screen and its styles are in.
 */
export function KitScreenReady() {
	useEffect(() => {
		const region = document.querySelector<HTMLElement>("[data-screen-region]");
		if (!region) return;
		region.dataset.screenReady = "";
		return () => {
			delete region.dataset.screenReady;
		};
	}, []);
	return null;
}

/**
 * Shows one kit screen in the frame of its layout: the same top bar, sidebar or admin sidebar
 * and main region the product routes use, without their guards, so the screen has the width it
 * has in the product. The screen itself sits in `data-screen-region`; the "Sample content"
 * banner is outside it, and the clock is pinned to the design's moment.
 */
export function KitScreenFrame({
	layout,
	children,
}: {
	layout: LayoutName;
	children: ReactNode;
}) {
	const region = <div data-screen-region="">{children}</div>;
	const banner = (
		<div className="kit-screen-banner">
			<Banner
				tone="info"
				title={m.common_kit_screens_banner_title()}
				text={m.common_kit_screens_banner_text()}
			/>
		</div>
	);
	return (
		<PinnedClock>
			{layout === "bare" ? (
				<BareFrame>
					{banner}
					{region}
				</BareFrame>
			) : (
				<ShellFrame layout={layout}>
					{banner}
					{region}
				</ShellFrame>
			)}
		</PinnedClock>
	);
}
