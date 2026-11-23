import type { ReactNode } from "react";
import { Banner } from "#/components/ui/feedback/banner";
import { m } from "#/i18n/paraglide/messages.js";
import { BareFrame } from "../layouts/bare-frame";
import { ShellFrame } from "../layouts/shell-frame";
import type { LayoutName } from "../route-manifest";
import { PinnedClock } from "./pinned-clock";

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
