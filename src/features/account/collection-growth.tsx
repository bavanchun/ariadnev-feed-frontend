import { useNow } from "#/app/clock";
import { AreaChart, BarChart } from "#/components/charts";
import { Delta } from "#/components/ui/display/delta";
import { m } from "#/i18n/paraglide/messages.js";
import { date, number, signed } from "#/lib/format";
import { AccPanel } from "./acc-panel";
import type { RepoSummary } from "./model";
import { RepoLink } from "./repo-parts";

const days = 30;
const dayMs = 86_400_000;

/** Stars a repository gained on each of the last `days` days, oldest first, never below zero. */
function dailyGains(history: number[]): number[] {
	const tail = history.slice(-(days + 1));
	const out: number[] = [];
	for (let i = 1; i < tail.length; i++) {
		out.push(Math.max(0, (tail[i] ?? 0) - (tail[i - 1] ?? 0)));
	}
	while (out.length < days) out.unshift(0);
	return out;
}

/** The share a repository's seven-day gain makes of the stars it had a week ago, in percent. */
const weekPercent = (repo: RepoSummary) =>
	(repo.weekGain / Math.max(1, repo.stars - repo.weekGain)) * 100;

/**
 * What the collection's repositories gained together: the totals, the daily gain over thirty days
 * and the seven-day gain of each repository, summed from their daily star snapshots.
 */
export function CollectionGrowth({
	name,
	repos,
}: {
	name: string;
	repos: RepoSummary[];
}) {
	const now = useNow();
	const total = new Array<number>(days).fill(0);
	for (const repo of repos) {
		dailyGains(repo.history).forEach((gain, index) => {
			total[index] = (total[index] ?? 0) + gain;
		});
	}
	const stars = repos.reduce((sum, repo) => sum + repo.stars, 0);
	const week = repos.reduce((sum, repo) => sum + repo.weekGain, 0);
	const fastest = [...repos].sort((a, b) => weekPercent(b) - weekPercent(a))[0];
	const labels = Array.from({ length: days }, (_, index) =>
		date(now.getTime() - (days - 1 - index) * dayMs, "day"),
	);
	const bars = [...repos]
		.sort((a, b) => b.weekGain - a.weekGain)
		.slice(0, 8)
		.map((repo) => ({
			label: repo.id,
			value: repo.weekGain,
			colour: (repo.weekGain > 0 ? 2 : repo.weekGain < 0 ? 4 : 0) as 0 | 2 | 4,
		}));
	return (
		<AccPanel
			id="growth"
			title={m.account_growth_title()}
			desc={m.account_growth_desc()}
		>
			<div className="acc-growth">
				<dl className="acc-kv acc-kv--stats">
					<div>
						<dt>{m.account_growth_stars()}</dt>
						<dd className="t-num">{number(stars)}</dd>
					</div>
					<div>
						<dt>{m.account_growth_week()}</dt>
						<dd>
							<Delta value={week} />
						</dd>
					</div>
					<div>
						<dt>{m.account_growth_fastest()}</dt>
						<dd>
							{fastest ? (
								<>
									<Delta value={weekPercent(fastest)} asPercent />
									<span className="acc-stat-sub">
										<RepoLink id={fastest.id} className="t-truncate" />
									</span>
								</>
							) : null}
						</dd>
					</div>
				</dl>
				<div className="acc-growth__charts">
					<figure className="acc-figure">
						<figcaption className="t-label">
							{m.account_growth_daily()}
						</figcaption>
						<AreaChart
							series={[
								{ name: m.account_growth_series(), values: total, colour: 2 },
							]}
							xLabels={labels}
							height={220}
							title={m.account_growth_chart_title({ name })}
							formatValue={(value) => signed(value)}
						/>
					</figure>
					<figure className="acc-figure acc-coll-bars">
						<figcaption className="t-label">
							{m.account_growth_by_repo()}
						</figcaption>
						<BarChart
							data={bars}
							title={m.account_growth_bars_title()}
							format={(value) => signed(value)}
						/>
					</figure>
				</div>
			</div>
		</AccPanel>
	);
}
