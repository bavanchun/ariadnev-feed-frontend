import { AppLink } from "#/app/app-link";
import { Button } from "#/components/ui/actions";
import { m } from "#/i18n/paraglide/messages.js";
import type { KitSection } from "../registry";

function ScreensIndex() {
	return (
		<div className="ks-cluster">
			<Button
				variant="secondary"
				iconStart="grid"
				render={<AppLink href="/kit/screens" />}
			>
				{m.common_kit_screens_open()}
			</Button>
		</div>
	);
}

export const kitSection: KitSection = {
	id: "screens",
	order: 130,
	titleKey: m.common_kit_screens_section_title,
	descKey: m.common_kit_screens_section_desc,
	Section: ScreensIndex,
};
