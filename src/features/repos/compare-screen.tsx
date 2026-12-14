import { useState } from "react";
import { AppLink } from "#/app/app-link";
import { Page, PageHeader } from "#/app/shell/page-header";
import { AreaChart, seriesPalette } from "#/components/charts";
import { Icon } from "#/components/icon/icon";
import { Button, Chip, IconButton } from "#/components/ui/actions";
import {
	Card,
	CardBody,
	CardHeader,
	CardTitle,
} from "#/components/ui/display/card";
import { Segmented } from "#/components/ui/inputs";
import { Menu } from "#/components/ui/overlays/menu";
import { EmptyState } from "#/components/ui/states/empty-state";
import { m } from "#/i18n/paraglide/messages.js";
import { date, number, percent, signed } from "#/lib/format";
import { changeClass } from "../core-screens/change-class";
import "../core-screens/core.css";
import "./compare.css";
import {
	type CompareRepoView,
	type CompareView,
	maxCompared,
} from "./compare-model";
import { knownDays } from "./repo-model";

type Range = 30 | 90;
type Mode = "normalised" | "absolute";

const dayMs = 86_400_000;

/** A metric of the side-by-side table: how to read it off a repository and which end wins. */
type Metric = {
	key: string;
	label: string;
	/** Null when there is nothing to measure it from: shown as a dash, and it never leads. */
	value: (repo: CompareRepoView) => number | string | null;
	show: (value: number | string) => React.ReactNode;
	best?: "max" | "min";
	numeric?: boolean;
};

const gain = (value: number | string) => (
	<span className={`t-num ${changeClass(Number(value))}`}>
		{signed(Number(value))}
	</span>
);

export function CompareScreen({
	view,
	onAdd,
	onRemove,
	onUseTopThree,
}: {
	view: CompareView;
	onAdd: (id: string) => void;
	onRemove: (id: string) => void;
	onUseTopThree?: () => void;
}) {
	const [range, setRange] = useState<Range>(90);
	const [mode, setMode] = useState<Mode>("normalised");
	const repos = view.repos;
	const candidates = view.candidates;
	const full = repos.length >= maxCompared;

	const metrics: Metric[] = [
		{
			key: "stars",
			label: m.core_rank_col_stars(),
			value: (r) => r.stars,
			show: (v) => number(Number(v)),
			best: "max",
			numeric: true,
		},
		{
			key: "day",
			label: m.core_repo_gain_day(),
			value: (r) => r.gains.day,
			show: gain,
			best: "max",
			numeric: true,
		},
		{
			key: "week",
			label: m.core_repo_gain_week(),
			value: (r) => r.gains.week,
			show: gain,
			best: "max",
			numeric: true,
		},
		{
			key: "month",
			label: m.core_repo_gain_month(),
			value: (r) => r.gains.month,
			show: gain,
			best: "max",
			numeric: true,
		},
		{
			key: "growth",
			label: m.core_cmp_page_growth_week(),
			value: (r) => r.weekGrowth,
			show: (v) => (
				<span className={changeClass(Number(v))}>
					{percent(Number(v), { signed: true, digits: 1, fixed: true })}
				</span>
			),
			best: "max",
			numeric: true,
		},
		{
			key: "rank",
			label: m.core_cmp_page_rank_sample({ n: number(view.ranked) }),
			value: (r) => r.weekRank,
			show: (v) => `#${v}`,
			best: "min",
			numeric: true,
		},
		{
			key: "lang",
			label: m.core_rank_col_lang(),
			value: (r) => r.language,
			show: (v) => v,
		},
		{
			key: "topics",
			label: m.core_repo_topics(),
			value: (r) => r.topics.map((topic) => `#${topic}`).join(" "),
			show: (v) => v,
		},
	];
	const leader = (metric: Metric): number | string | null => {
		if (!metric.best || repos.length < 2) return null;
		const values = repos
			.map((repo) => metric.value(repo))
			.filter((value) => value !== null)
			.map(Number);
		// A lead needs someone to be ahead of.
		if (values.length < 2) return null;
		return metric.best === "max" ? Math.max(...values) : Math.min(...values);
	};
	const mark = (
		<span className="core-lead">
			<Icon name="check" size={12} />
			<span>{m.core_cmp_page_leader()}</span>
		</span>
	);
	const who = (repo: CompareRepoView, index: number) => (
		<span
			className={`core-cmp-th c-${seriesPalette(index)}${seriesPalette(index) === 0 ? " is-dash" : ""}`}
		>
			<span className="swatch swatch--line" aria-hidden="true" />
			<AppLink href={repo.href} className="t-repo">
				{repo.id}
			</AppLink>
		</span>
	);

	const show = (metric: Metric, value: number | string | null) =>
		value === null ? "—" : metric.show(value);

	const end = Date.parse(view.endsOn);
	// The lines share one axis, so it starts on the first day every repository has a figure.
	const history = knownDays(
		repos.map((repo) => repo.totals.slice(-range)),
		Array.from({ length: range }, (_, i) =>
			date(end - (range - 1 - i) * dayMs, "day"),
		),
	);
	const series = repos.map((repo, index) => {
		const values = history.series[index] ?? [];
		const start = values[0] || 1;
		return {
			name: repo.id,
			values: values.map((value) =>
				mode === "normalised"
					? Math.round(((value - start) / start) * 10_000) / 100
					: value - start,
			),
			colour: seriesPalette(index),
		};
	});
	return (
		<Page width="wide" className="core-page core-compare">
			<PageHeader
				title={m.common_route_compare()}
				description={m.core_cmp_page_lead()}
			/>
			<div className="core-compare__body">
				<div className="core-cmp-picks">
					{repos.length ? (
						<ul
							className="core-cmp-chips"
							aria-label={m.core_cmp_page_chosen()}
						>
							{repos.map((repo, index) => (
								<li
									key={repo.id}
									className={seriesPalette(index) === 0 ? "is-dash" : undefined}
								>
									<Chip
										label={repo.id}
										color={seriesPalette(index)}
										onRemove={() => onRemove(repo.id)}
									/>
								</li>
							))}
						</ul>
					) : null}
					<div className="core-cmp-add">
						<Menu
							label={m.core_cmp_page_add()}
							trigger={
								<Button
									iconStart="plus"
									iconEnd="chevron-down"
									disabled={full}
									aria-describedby="core-cmp-maxnote"
								>
									{m.core_cmp_page_add()}
								</Button>
							}
							items={[
								{ kind: "heading", label: m.core_cmp_page_add_hint() },
								...candidates
									.filter((c) => !repos.some((repo) => repo.id === c.id))
									.map((candidate) => ({
										label: candidate.id,
										onSelect: () => onAdd(candidate.id),
									})),
							]}
						/>
						<p
							className="t-sm core-muted core-cmp-maxnote"
							id="core-cmp-maxnote"
							tabIndex={-1}
							hidden={!full}
						>
							{m.core_cmp_page_max_note({ max: maxCompared })}
						</p>
					</div>
				</div>
				{repos.length === 0 ? (
					<Card className="core-state">
						<EmptyState
							icon="chart"
							headingLevel="h2"
							title={m.core_cmp_page_empty_title()}
							text={m.core_cmp_page_empty_text()}
							actions={
								onUseTopThree ? (
									<Button
										variant="primary"
										iconStart="trending-up"
										onClick={onUseTopThree}
									>
										{m.core_cmp_page_top_three()}
									</Button>
								) : undefined
							}
						/>
					</Card>
				) : (
					<>
						<section
							className="card core-section"
							aria-labelledby="core-cmp-chart"
						>
							<CardHeader>
								<CardTitle>
									<span id="core-cmp-chart">{m.core_cmp_page_growth()}</span>
								</CardTitle>
								<div className="cluster">
									<Segmented
										size="sm"
										aria-label={m.core_repo_range()}
										value={String(range)}
										onValueChange={(next) => setRange(Number(next) as Range)}
										options={[
											{ value: "30", label: m.core_repo_range_30() },
											{ value: "90", label: m.core_repo_range_90() },
										]}
									/>
									<Segmented
										size="sm"
										aria-label={m.core_cmp_page_scale()}
										value={mode}
										onValueChange={(next) => setMode(next as Mode)}
										options={[
											{
												value: "normalised",
												label: m.core_cmp_page_normalised(),
											},
											{ value: "absolute", label: m.core_cmp_page_absolute() },
										]}
									/>
								</div>
							</CardHeader>
							<CardBody>
								<p className="t-sm core-muted core-cmp-note">
									{mode === "normalised"
										? m.core_cmp_page_norm_note()
										: m.core_cmp_page_abs_note()}
								</p>
								{history.labels.length < 2 ? (
									<p className="t-sm core-muted">
										{m.core_cmp_page_no_history()}
									</p>
								) : (
									<div className="core-chart">
										<AreaChart
											series={series}
											xLabels={history.labels}
											height={300}
											zeroBased
											legend
											fill={false}
											title={
												mode === "normalised"
													? m.core_cmp_page_chart_norm({ days: range })
													: m.core_cmp_page_chart_abs({ days: range })
											}
											formatY={(v) =>
												mode === "normalised"
													? percent(v, { digits: 1, fixed: true })
													: number(v)
											}
											formatValue={(v) =>
												mode === "normalised"
													? percent(v, { signed: true, digits: 1, fixed: true })
													: signed(v)
											}
										/>
									</div>
								)}
							</CardBody>
						</section>
						<section
							className="core-section-plain"
							aria-labelledby="core-cmp-table"
						>
							<h2 className="t-h3" id="core-cmp-table">
								{m.core_cmp_page_side()}
							</h2>
							<div className="table-wrap core-cmp-desktop">
								<table className="table core-cmp-table">
									<caption className="sr-only">
										{m.core_cmp_page_table_caption()}
									</caption>
									<thead>
										<tr>
											<th scope="col">
												<span className="sr-only">
													{m.core_cmp_page_metric()}
												</span>
											</th>
											{repos.map((repo, index) => (
												<th scope="col" key={repo.id}>
													<span
														className={`core-cmp-th c-${seriesPalette(index)}${seriesPalette(index) === 0 ? " is-dash" : ""}`}
													>
														<span
															className="swatch swatch--line"
															aria-hidden="true"
														/>
														<AppLink href={repo.href} className="t-repo">
															{repo.id}
														</AppLink>
														<IconButton
															icon="x"
															size="sm"
															label={m.core_cmp_page_remove_named({
																name: repo.id,
															})}
															onClick={() => onRemove(repo.id)}
														/>
													</span>
												</th>
											))}
										</tr>
									</thead>
									<tbody>
										{metrics.map((metric) => {
											const best = leader(metric);
											return (
												<tr key={metric.key}>
													<th scope="row">{metric.label}</th>
													{repos.map((repo) => {
														const value = metric.value(repo);
														const lead = best !== null && value === best;
														return (
															<td
																key={repo.id}
																className={`${metric.numeric ? "num" : ""}${lead ? " is-lead" : ""}`}
															>
																{show(metric, value)}
																{lead ? mark : null}
															</td>
														);
													})}
												</tr>
											);
										})}
									</tbody>
								</table>
							</div>
							<div className="core-cmp-blocks core-cmp-phone">
								{metrics.map((metric) => {
									const best = leader(metric);
									return (
										<section
											className="core-cmp-metric"
											key={metric.key}
											aria-labelledby={`core-cmp-m-${metric.key}`}
										>
											<h3
												className="core-cmp-metric__h"
												id={`core-cmp-m-${metric.key}`}
											>
												{metric.label}
											</h3>
											<ul className="core-cmp-metric__list">
												{repos.map((repo, index) => {
													const value = metric.value(repo);
													const lead = best !== null && value === best;
													return (
														<li
															key={repo.id}
															className={`core-cmp-metric__row${lead ? " is-lead" : ""}`}
														>
															{who(repo, index)}
															<span
																className={`core-cmp-metric__val${metric.best ? " t-num" : ""}`}
															>
																{show(metric, value)}
																{lead ? mark : null}
															</span>
														</li>
													);
												})}
											</ul>
										</section>
									);
								})}
							</div>
						</section>
					</>
				)}
			</div>
		</Page>
	);
}
