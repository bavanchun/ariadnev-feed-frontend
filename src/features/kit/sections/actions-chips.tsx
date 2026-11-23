import { type CSSProperties, type ReactNode, useState } from "react";
import { Chip } from "#/components/ui/actions";
import { m } from "#/i18n/paraglide/messages.js";
import { languages, sources, topics } from "../fixtures/actions-chips";
import { KitSub } from "../kit-layout";
import type { KitSection } from "../registry";

const gap = (value: string) => ({ "--gap": value }) as CSSProperties;

const topicLabel = {
	ai: m.ui_inputs_kit_topic_ai,
	dotnet: m.ui_inputs_kit_topic_dotnet,
	frontend: m.ui_inputs_kit_topic_frontend,
	database: m.ui_inputs_kit_topic_database,
	tooling: m.ui_inputs_kit_topic_tooling,
	infra: m.ui_inputs_kit_topic_infra,
	security: m.ui_inputs_kit_topic_security,
};
const sourceLabel = {
	hn: m.ui_inputs_kit_source_hn,
	release: m.ui_inputs_kit_source_release,
};

function Labelled({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="kit-state">
			{children}
			<span className="kit-state__label">{label}</span>
		</div>
	);
}

function Chips() {
	const [filters, setFilters] = useState<readonly string[]>(languages);
	return (
		<div className="ks-stack" style={gap("var(--sp-9)")}>
			<KitSub
				title={m.ui_inputs_kit_comp_chips()}
				note={m.ui_inputs_kit_comp_chips_note()}
			>
				<div className="kit-demo">
					<div className="ks-stack" style={gap("var(--sp-4)")}>
						<div className="kit-row">
							{topics.map((topic, index) => (
								<Chip
									key={topic}
									label={topicLabel[topic]()}
									color={0}
									defaultPressed={index < 2}
								/>
							))}
						</div>
						<div className="kit-row">
							<Chip
								label={m.ui_inputs_kit_chip_plain()}
								defaultPressed={false}
							/>
							<Chip label={m.ui_inputs_kit_chip_selected()} defaultPressed />
							<Labelled label={m.ui_inputs_kit_state_hover()}>
								<Chip
									label={m.ui_inputs_kit_chip_plain()}
									className="is-hover"
								/>
							</Labelled>
							<Chip label={m.ui_inputs_kit_chip_small()} size="sm" />
							<Chip label="dev.to" icon="rss" />
						</div>
						{/* A source keeps its hue only in the dot; selected is the same cyan wash and check. */}
						<Labelled label={m.ui_inputs_kit_chip_source_selected()}>
							<div className="kit-row">
								{sources.map((source) => (
									<Chip
										key={source.id}
										label={sourceLabel[source.id]()}
										color={source.hue}
										defaultPressed={source.pressed}
									/>
								))}
							</div>
						</Labelled>
						<div className="kit-row">
							<Labelled label={m.ui_inputs_kit_chip_hit_area()}>
								<span className="kit-hit">
									<Chip
										label={m.ui_inputs_kit_chip_plain()}
										defaultPressed={false}
									/>
								</span>
							</Labelled>
							<Labelled label={m.ui_inputs_kit_chip_hit_area_small()}>
								<span className="kit-hit">
									<Chip
										label={m.ui_inputs_kit_chip_small()}
										size="sm"
										defaultPressed={false}
									/>
								</span>
							</Labelled>
						</div>
						<div className="ks-cluster">
							{filters.map((language) => (
								<Chip
									key={language}
									label={language}
									color={0}
									onRemove={() =>
										setFilters((current) =>
											current.filter((l) => l !== language),
										)
									}
								/>
							))}
						</div>
					</div>
				</div>
			</KitSub>
		</div>
	);
}

export const kitSection: KitSection = {
	id: "actions-chips",
	order: 71,
	titleKey: m.ui_inputs_kit_group_actions,
	Section: Chips,
};
