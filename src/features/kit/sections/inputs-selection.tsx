import type { CSSProperties } from "react";
import {
	Checkbox,
	Radio,
	RadioGroup,
	Segmented,
	Switch,
	Tabs,
} from "#/components/ui/inputs";
import { m } from "#/i18n/paraglide/messages.js";
import { periods, sourceTabs } from "../fixtures/inputs-selection";
import { KitSub } from "../kit-layout";
import type { KitSection } from "../registry";

const gap = (value: string) => ({ "--gap": value }) as CSSProperties;

const periodLabel = {
	day: m.ui_inputs_kit_period_day,
	week: m.ui_inputs_kit_period_week,
	month: m.ui_inputs_kit_period_month,
};
const tabLabel = {
	all: m.ui_inputs_kit_tabs_all,
	hn: m.ui_inputs_kit_source_hn,
	rss: m.ui_inputs_kit_source_rss,
	release: m.ui_inputs_kit_source_release,
	devto: m.ui_inputs_kit_source_devto,
};

function Selection() {
	return (
		<div className="ks-stack" style={gap("var(--sp-9)")}>
			<KitSub title={m.ui_inputs_kit_comp_selection()}>
				<div className="kit-demo">
					<div className="kit-grid-2">
						<div className="ks-stack" style={gap("var(--sp-3)")}>
							<Checkbox label={m.ui_inputs_kit_check_releases()} />
							<Checkbox
								label={m.ui_inputs_kit_check_digest()}
								help={m.ui_inputs_kit_check_digest_help()}
								defaultChecked
							/>
							<Checkbox label={m.ui_inputs_kit_state_mixed()} indeterminate />
							<Checkbox label={m.ui_inputs_kit_state_disabled()} disabled />
							<RadioGroup
								aria-label={m.ui_inputs_kit_check_period()}
								defaultValue="week"
							>
								{periods.map((period) => (
									<Radio
										key={period}
										value={period}
										label={periodLabel[period]()}
									/>
								))}
								<Radio
									value="disabled"
									label={m.ui_inputs_kit_state_disabled()}
									disabled
								/>
							</RadioGroup>
						</div>
						<div className="ks-stack" style={gap("var(--sp-4)")}>
							<Switch
								label={m.ui_inputs_kit_switch_personal()}
								help={m.ui_inputs_kit_switch_personal_help()}
								defaultChecked
							/>
							<Switch label={m.ui_inputs_kit_switch_email()} />
							<Switch
								label={m.ui_inputs_kit_state_disabled()}
								defaultChecked
								disabled
							/>
						</div>
					</div>
				</div>
			</KitSub>
			<KitSub title={m.ui_inputs_kit_comp_segments()}>
				<div className="kit-demo">
					<div className="ks-stack" style={gap("var(--sp-4)")}>
						<div className="kit-row">
							<Segmented
								aria-label={m.ui_inputs_kit_check_period()}
								defaultValue="week"
								options={periods.map((period) => ({
									value: period,
									label: periodLabel[period](),
								}))}
							/>
							<Segmented
								aria-label={m.ui_inputs_kit_seg_view()}
								size="sm"
								defaultValue="grid"
								options={[
									{
										value: "grid",
										icon: "grid",
										label: m.ui_inputs_kit_seg_grid(),
									},
									{
										value: "list",
										icon: "list",
										label: m.ui_inputs_kit_seg_list(),
									},
								]}
							/>
						</div>
						<Tabs
							aria-label={m.ui_inputs_kit_tabs_label()}
							defaultValue="all"
							items={sourceTabs.map((tab) => ({
								value: tab.value,
								label: tabLabel[tab.value](),
								count: tab.count,
							}))}
						/>
					</div>
				</div>
			</KitSub>
		</div>
	);
}

export const kitSection: KitSection = {
	id: "inputs-selection",
	order: 73,
	titleKey: m.ui_inputs_kit_group_inputs,
	Section: Selection,
};
