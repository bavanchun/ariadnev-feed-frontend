import type { CSSProperties } from "react";
import { AreaChart } from "#/components/charts/area-chart";
import { BarChart } from "#/components/charts/bar-chart";
import { seriesOrder } from "#/components/charts/chart-series";
import { Donut } from "#/components/charts/donut";
import { Heatmap } from "#/components/charts/heatmap";
import { Sparkline } from "#/components/charts/sparkline";
import { Delta } from "#/components/ui/display/delta";
import { m } from "#/i18n/paraglide/messages.js";
import { compact, date, number, signed } from "#/lib/format";
import {
	chartsAnchor,
	chartsDigests,
	chartsLag,
	chartsLanguages,
	chartsRepos,
	chartsSources,
} from "../fixtures/charts-data";
import { KitSub } from "../kit-layout";
import type { KitSection } from "../registry";

const day = 86_400_000;
const stackGap = (gap: string) => ({ "--gap": gap }) as CSSProperties;

/** Stars gained on each of the last 30 days, from cumulative counts. */
const dailyGains = (history: readonly number[]) =>
	history.slice(-30).map((total, index, list) => {
		const before = index === 0 ? history[history.length - 31] : list[index - 1];
		return Math.max(0, total - (before ?? total));
	});

const sourceName = {
	hn: m.kit_sample_source_hn,
	rss: m.kit_sample_source_rss,
	release: m.kit_sample_source_release,
	devto: m.kit_sample_source_devto,
} as const;

const ollama = chartsRepos[1];
// The heatmap counts the gain of each of the 89 days after the first.
const heatValues = ollama.history
	.slice(1)
	.map((total, index) => Math.max(0, total - (ollama.history[index] ?? total)));

function Charts() {
	const days = Array.from({ length: 30 }, (_, index) =>
		date(chartsAnchor - (29 - index) * day, "day"),
	);
	const hours = chartsLag.hours.map((hour) => date(hour, "time"));

	return (
		<div className="ks-stack" style={stackGap("var(--sp-7)")}>
			<KitSub title={m.charts_kit_spark_sub()} note={m.charts_kit_spark_note()}>
				<div className="kit-sparks">
					{chartsRepos.map((repo, index) => (
						<div
							className="ks-card ks-card--pad ks-stack"
							style={stackGap("var(--sp-2)")}
							key={repo.id}
						>
							<span className="t-repo truncate min-w-0">{repo.id}</span>
							<div className="ks-spread">
								<span className="t-num t-h4">
									{m.charts_kit_stars({ n: compact(repo.stars) })}
								</span>
								<Delta value={repo.weekDelta} />
							</div>
							<Sparkline
								values={repo.history}
								width={220}
								height={44}
								colour={seriesOrder[index]}
								label={m.kit_sample_trend90()}
							/>
						</div>
					))}
				</div>
			</KitSub>
			<KitSub title={m.charts_kit_area_sub()} note={m.charts_kit_area_note()}>
				<div className="ks-card ks-card--pad">
					<AreaChart
						series={chartsRepos.map((repo) => ({
							name: repo.id,
							values: dailyGains(repo.history),
						}))}
						xLabels={days}
						height={260}
						title={m.charts_kit_area_title()}
						formatValue={(value) => signed(value)}
					/>
				</div>
			</KitSub>
			<KitSub title={m.charts_kit_lag_sub()}>
				<div className="ks-card ks-card--pad">
					<AreaChart
						series={[
							{ name: m.charts_kit_lag_series(), values: chartsLag.seconds },
						]}
						xLabels={hours}
						height={200}
						title={m.charts_kit_lag_title()}
						formatY={(value) => `${number(value)}s`}
						formatValue={(value) =>
							number(value, {
								style: "unit",
								unit: "second",
								unitDisplay: "short",
								maximumFractionDigits: 1,
							})
						}
					/>
				</div>
			</KitSub>
			<div className="kit-grid-2">
				<KitSub title={m.charts_kit_bars_sub()}>
					<div className="ks-card ks-card--pad">
						<BarChart
							data={chartsLanguages.map((item) => ({ ...item, colour: 0 }))}
							title={m.charts_kit_bars_title()}
							format={compact}
						/>
					</div>
				</KitSub>
				<KitSub title={m.charts_kit_vbars_sub()}>
					<div className="ks-card ks-card--pad">
						<BarChart
							orientation="vertical"
							height={200}
							data={chartsDigests.map((item) => ({
								label: date(`${item.date}T08:00:00+07:00`, "day"),
								value: item.stories,
							}))}
							title={m.charts_kit_vbars_title()}
						/>
					</div>
				</KitSub>
			</div>
			<div className="kit-grid-2">
				<KitSub title={m.charts_kit_donut_sub()}>
					<div className="ks-card ks-card--pad">
						<Donut
							segments={chartsSources.map((item) => ({
								label: sourceName[item.source](),
								value: item.stories,
							}))}
							title={m.charts_kit_donut_title()}
							centerLabel={m.charts_kit_donut_center()}
						/>
					</div>
				</KitSub>
				<KitSub title={m.charts_kit_heat_sub()} note={m.charts_kit_heat_note()}>
					<div className="ks-card ks-card--pad">
						<Heatmap
							values={heatValues}
							start="2026-08-26"
							title={m.charts_kit_heat_title()}
							format={(value) => signed(value)}
						/>
					</div>
				</KitSub>
			</div>
		</div>
	);
}

export const kitSection: KitSection = {
	id: "charts",
	order: 80,
	titleKey: m.charts_kit_title,
	descKey: m.charts_kit_desc,
	Section: Charts,
};
