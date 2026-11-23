import { Icon } from "#/components/icon/icon";
import { iconNames } from "#/components/icon/icon-names";
import { m } from "#/i18n/paraglide/messages.js";
import type { KitSection } from "../registry";

function Icons() {
	return (
		<div className="ks-stack">
			<p className="t-secondary kit-measure">
				{m.kit_icons_desc({ count: iconNames.length })}
			</p>
			<div className="kit-icons">
				{iconNames.map((name) => (
					<div key={name} className="kit-icon">
						<Icon name={name} size={20} />
						<code>{name}</code>
					</div>
				))}
			</div>
		</div>
	);
}

export const kitSection: KitSection = {
	id: "icons",
	order: 60,
	titleKey: m.kit_icons_title,
	Section: Icons,
};
