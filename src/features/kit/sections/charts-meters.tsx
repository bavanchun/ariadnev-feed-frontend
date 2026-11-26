import type { CSSProperties } from "react";
import { Meter } from "#/components/charts/meter";
import { m } from "#/i18n/paraglide/messages.js";
import { chartsQuota } from "../fixtures/charts-data";
import type { KitSection } from "../registry";

function Meters() {
	return (
		<div
			className="ks-stack"
			style={{ "--gap": "var(--sp-4)", maxWidth: "32rem" } as CSSProperties}
		>
			{chartsQuota.map((key) => (
				<Meter
					key={key.name}
					value={key.used}
					max={key.limit}
					label={key.name}
				/>
			))}
		</div>
	);
}

export const kitSection: KitSection = {
	id: "charts-meters",
	order: 81,
	titleKey: m.charts_kit_meter_sub,
	descKey: m.charts_kit_meter_note,
	Section: Meters,
};
