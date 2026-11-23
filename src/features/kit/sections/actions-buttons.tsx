import type { CSSProperties, ReactNode } from "react";
import { Button, ButtonGroup, IconButton } from "#/components/ui/actions";
import { m } from "#/i18n/paraglide/messages.js";
import { KitSub } from "../kit-layout";
import type { KitSection } from "../registry";

function Labelled({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="kit-state">
			{children}
			<span className="kit-state__label">{label}</span>
		</div>
	);
}

function Buttons() {
	return (
		<div
			className="ks-stack"
			style={{ "--gap": "var(--sp-9)" } as CSSProperties}
		>
			<KitSub
				title={m.ui_inputs_kit_comp_buttons()}
				note={m.ui_inputs_kit_comp_buttons_note()}
			>
				<div className="ks-stack">
					<div className="kit-demo">
						<div className="kit-row">
							<Button variant="primary">{m.ui_inputs_kit_btn_primary()}</Button>
							<Button variant="secondary">
								{m.ui_inputs_kit_btn_secondary()}
							</Button>
							<Button variant="ghost">{m.ui_inputs_kit_btn_ghost()}</Button>
							<Button variant="danger">{m.ui_inputs_kit_btn_danger()}</Button>
							<Button variant="danger-ghost">
								{m.ui_inputs_kit_btn_danger_ghost()}
							</Button>
							<Button variant="link">{m.ui_inputs_kit_btn_link()}</Button>
						</div>
					</div>
					<div className="kit-demo">
						<div className="kit-row">
							<Button variant="primary" iconStart="bookmark">
								{m.ui_inputs_kit_state_default()}
							</Button>
							<Button
								variant="primary"
								iconStart="bookmark"
								className="is-hover"
							>
								{m.ui_inputs_kit_state_hover()}
							</Button>
							<Button
								variant="primary"
								iconStart="bookmark"
								className="is-focus"
							>
								{m.ui_inputs_kit_state_focus()}
							</Button>
							<Button variant="primary" iconStart="bookmark" disabled>
								{m.ui_inputs_kit_state_disabled()}
							</Button>
							<Labelled label={m.ui_inputs_kit_state_loading()}>
								<Button variant="primary" iconStart="bookmark" loading>
									{m.ui_inputs_kit_state_loading()}
								</Button>
							</Labelled>
							<Button className="is-hover">
								{m.ui_inputs_kit_state_hover_secondary()}
							</Button>
							<Button disabled>
								{m.ui_inputs_kit_state_disabled_secondary()}
							</Button>
						</div>
					</div>
					<div className="kit-demo">
						<div className="kit-row">
							<Button size="sm" variant="primary">
								{m.ui_inputs_kit_btn_small()}
							</Button>
							<Button variant="primary">{m.ui_inputs_kit_btn_medium()}</Button>
							<Button size="lg" variant="primary" iconEnd="arrow-right">
								{m.ui_inputs_kit_btn_large()}
							</Button>
							<IconButton
								icon="refresh"
								label={m.ui_inputs_kit_btn_refresh()}
								size="sm"
								variant="secondary"
							/>
							<IconButton
								icon="bookmark"
								label={m.ui_inputs_kit_btn_save()}
								variant="secondary"
							/>
							<IconButton
								icon="more"
								label={m.ui_inputs_kit_btn_more()}
								size="lg"
								variant="secondary"
							/>
							<ButtonGroup>
								<Button size="sm">{m.ui_inputs_kit_period_day()}</Button>
								<Button size="sm">{m.ui_inputs_kit_period_week()}</Button>
								<Button size="sm">{m.ui_inputs_kit_period_month()}</Button>
							</ButtonGroup>
							<Button iconStart="github" variant="secondary">
								{m.ui_inputs_kit_btn_github()}
							</Button>
							<Button iconStart="google" variant="secondary">
								{m.ui_inputs_kit_btn_google()}
							</Button>
						</div>
					</div>
				</div>
			</KitSub>
		</div>
	);
}

export const kitSection: KitSection = {
	id: "actions-buttons",
	order: 70,
	titleKey: m.ui_inputs_kit_group_actions,
	Section: Buttons,
};
