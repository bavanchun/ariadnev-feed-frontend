import { useState } from "react";
import { Button, Chip } from "#/components/ui/actions";
import { Count } from "#/components/ui/display/badge";
import type { ColourIndex } from "#/components/ui/display/colour-policy";
import { Segmented } from "#/components/ui/inputs";
import { Sheet } from "#/components/ui/overlays/sheet";
import { m } from "#/i18n/paraglide/messages.js";
import "./feed.css";

export type FeedScope = "foryou" | "all";

/** What the filters have chosen. Empty lists and an empty language mean no filter. */
export type FeedFilterState = {
	topics: string[];
	sources: string[];
	language: string;
};

export type FilterOption = {
	value: string;
	label: string;
	/** The data colour of a source's dot; neutral without one. */
	colour?: ColourIndex;
};

export type FeedFiltersProps = {
	scope: FeedScope;
	onScopeChange?: (scope: FeedScope) => void;
	filters: FeedFilterState;
	onFiltersChange?: (filters: FeedFilterState) => void;
	options: {
		topics?: FilterOption[];
		sources?: FilterOption[];
		languages?: FilterOption[];
	};
	/**
	 * Why the controls cannot be used. When it is set they are disabled and the sentence is
	 * shown under them, so a disabled control always says why.
	 */
	reason?: string;
};

const toggled = (list: string[], value: string, on: boolean) =>
	on ? [...list, value] : list.filter((item) => item !== value);

function Groups({
	filters,
	onFiltersChange,
	options,
	idPrefix,
}: Pick<FeedFiltersProps, "filters" | "onFiltersChange" | "options"> & {
	idPrefix: string;
}) {
	const change = (patch: Partial<FeedFilterState>) =>
		onFiltersChange?.({ ...filters, ...patch });
	const groups = [
		{
			id: "topic",
			label: m.core_feed_filter_topic(),
			options: options.topics ?? [],
			isOn: (value: string) => filters.topics.includes(value),
			set: (value: string, on: boolean) =>
				change({ topics: toggled(filters.topics, value, on) }),
		},
		{
			id: "source",
			label: m.core_feed_filter_source(),
			options: options.sources ?? [],
			isOn: (value: string) => filters.sources.includes(value),
			set: (value: string, on: boolean) =>
				change({ sources: toggled(filters.sources, value, on) }),
		},
	].filter((group) => group.options.length > 0);
	return (
		<>
			{groups.map((group) => (
				// biome-ignore lint/a11y/useSemanticElements: a fieldset and its legend cannot be grid items, and the design lays each group out as a two-column grid.
				<div
					key={group.id}
					className="core-filter"
					role="group"
					aria-labelledby={`${idPrefix}-${group.id}`}
				>
					<span className="core-filter__label" id={`${idPrefix}-${group.id}`}>
						{group.label}
					</span>
					<div className="core-filter__chips">
						{group.options.map((option) => (
							<Chip
								key={option.value}
								size="sm"
								label={option.label}
								color={option.colour}
								pressed={group.isOn(option.value)}
								onPressedChange={(on) => group.set(option.value, on)}
							/>
						))}
					</div>
				</div>
			))}
			{options.languages?.length ? (
				// biome-ignore lint/a11y/useSemanticElements: a fieldset and its legend cannot be grid items, and the design lays each group out as a two-column grid.
				<div
					className="core-filter"
					role="group"
					aria-labelledby={`${idPrefix}-lang`}
				>
					<span className="core-filter__label" id={`${idPrefix}-lang`}>
						{m.core_feed_filter_lang()}
					</span>
					<Segmented
						size="sm"
						aria-label={m.core_feed_filter_lang()}
						value={filters.language || "all"}
						onValueChange={(language) =>
							change({ language: language === "all" ? "" : language })
						}
						options={[
							{ value: "all", label: m.core_feed_all() },
							...options.languages.map(({ value, label }) => ({
								value,
								label,
							})),
						]}
					/>
				</div>
			) : null}
		</>
	);
}

/**
 * The feed's scope switch and filter groups, as the design draws them: the scope and the chips
 * on wide screens, one summary row with a Filters button (and the same controls in a sheet) on
 * phones. With a `reason` every control is disabled and the reason is written under them.
 */
export function FeedFilters({
	scope,
	onScopeChange,
	filters,
	onFiltersChange,
	options,
	reason,
}: FeedFiltersProps) {
	const [open, setOpen] = useState(false);
	const active =
		filters.topics.length + filters.sources.length + (filters.language ? 1 : 0);
	const named = [
		...filters.topics.map(
			(value) => options.topics?.find((o) => o.value === value)?.label,
		),
		...filters.sources.map(
			(value) => options.sources?.find((o) => o.value === value)?.label,
		),
		filters.language
			? options.languages?.find((o) => o.value === filters.language)?.label
			: undefined,
	].filter(Boolean);
	const summary = active
		? m.core_feed_sum_all_filtered({ filters: named.join(" · ") })
		: m.core_feed_sum_all();
	const clear = () =>
		onFiltersChange?.({ topics: [], sources: [], language: "" });
	const scopeControl = (
		<Segmented
			aria-label={m.core_feed_scope()}
			value={scope}
			onValueChange={(value) => onScopeChange?.(value as FeedScope)}
			options={[
				{ value: "foryou", label: m.core_feed_for_you(), icon: "sparkles" },
				{ value: "all", label: m.core_feed_all() },
			]}
		/>
	);
	return (
		<fieldset className="core-feed-controls" disabled={reason !== undefined}>
			<div className="core-feed-compact">
				<span className="core-feed-compact__text">{summary}</span>
				<Button
					variant="secondary"
					size="sm"
					iconStart="sliders"
					className="core-feed-compact__btn"
					onClick={() => setOpen(true)}
				>
					<span>{m.core_feed_filters()}</span>
					{active ? <Count>{active}</Count> : null}
				</Button>
			</div>
			<div className="core-feed-scope">{scopeControl}</div>
			<div className="core-feed-summary">
				{active ? (
					<p className="t-sm t-secondary">
						{summary}{" "}
						<button type="button" className="btn btn--link" onClick={clear}>
							{m.core_feed_clear()}
						</button>
					</p>
				) : null}
			</div>
			<div className="core-filters">
				<div className="core-filters__groups">
					<Groups
						filters={filters}
						onFiltersChange={onFiltersChange}
						options={options}
						idPrefix="core-fg-desk"
					/>
				</div>
			</div>
			{reason ? (
				<p className="t-sm core-muted core-toolbar__reason">{reason}</p>
			) : null}
			<Sheet
				open={open}
				onOpenChange={setOpen}
				title={m.core_feed_filters()}
				actions={
					<>
						<Button variant="ghost" onClick={clear}>
							{m.core_feed_clear()}
						</Button>
						<Button variant="primary" onClick={() => setOpen(false)}>
							{m.core_action_done()}
						</Button>
					</>
				}
			>
				<div className="core-feed-sheet">
					{scopeControl}
					<Groups
						filters={filters}
						onFiltersChange={onFiltersChange}
						options={options}
						idPrefix="core-fg-sheet"
					/>
				</div>
			</Sheet>
		</fieldset>
	);
}
