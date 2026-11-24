import type { ReactNode } from "react";
import { Badge } from "#/components/ui/display/badge";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { date, number, signed } from "#/lib/format";
import type { HowExample } from "./model";
import "./landing.css";

const day = 86_400_000;
const barStep = 10;

/** Each day of the chart with its time, which is also its key. */
function dayRows(example: HowExample, first: Date) {
	return example.days.map(([added, removed], index) => ({
		at: first.getTime() + index * day,
		added,
		removed,
	}));
}

function Term({
	figure,
	caption,
	className,
}: {
	figure: string;
	caption: string;
	className?: string;
}) {
	return (
		<div className={cn("wl-eq__term", className)}>
			<span className="wl-eq__num">{figure}</span>
			<span className="wl-eq__cap">{caption}</span>
		</div>
	);
}

/** The new stars and unstars of each day, drawn on one scale so small unstar bars stay true. */
function FlowChart({ example }: { example: HowExample }) {
	const chartDays = example.days.length;
	const width = chartDays * barStep;
	const height = 100;
	const maxUp = Math.max(1, ...example.days.map(([added]) => added));
	const maxDown = Math.max(1, ...example.days.map(([, removed]) => removed));
	const span = maxUp + maxDown;
	const base = height * (maxUp / span);
	const scale = height / span;
	const title = m.landing_how_chart_title({ repo: example.repo });
	const first = new Date(example.firstDay);
	const series = dayRows(example, first);
	return (
		<figure className="wl-flow">
			<figcaption className="wl-flow__cap">
				<span className="wl-flow__title">{title}</span>
				<span className="wl-flow__legend">
					<span className="wl-key wl-key--up">{m.landing_how_gained()}</span>
					<span className="wl-key wl-key--down">{m.landing_how_lost()}</span>
					<Badge icon="info">{m.landing_sample()}</Badge>
				</span>
			</figcaption>
			<div className="wl-flow__plot">
				<svg
					className="wl-flow__svg"
					viewBox={`0 0 ${width} ${height}`}
					preserveAspectRatio="none"
					aria-hidden="true"
					focusable="false"
				>
					<line
						className="wl-flow__base"
						x1={0}
						x2={width}
						y1={base}
						y2={base}
					/>
					{series.map(({ at, added, removed }, index) => {
						const x = index * barStep + 2;
						const today = index === chartDays - 1;
						return (
							<g key={at}>
								<rect
									className={cn("wl-flow__up", today && "is-today")}
									x={x}
									width={6}
									y={base - added * scale}
									height={Math.max(0.5, added * scale)}
								/>
								<rect
									className={cn("wl-flow__down", today && "is-today")}
									x={x}
									width={6}
									y={base + 0.6}
									height={Math.max(1, removed * scale)}
								/>
							</g>
						);
					})}
				</svg>
			</div>
			<div className="wl-flow__axis" aria-hidden="true">
				<span>{date(first, "day")}</span>
				<span>{m.landing_how_chart_today()}</span>
			</div>
			<div className="sr-only">
				<table>
					<caption>{`${title} (${m.landing_sample()})`}</caption>
					<thead>
						<tr>
							<th scope="col">{m.landing_how_day()}</th>
							<th scope="col">{m.landing_how_gained()}</th>
							<th scope="col">{m.landing_how_lost()}</th>
						</tr>
					</thead>
					<tbody>
						{series.map(({ at, added, removed }) => (
							<tr key={at}>
								<th scope="row">{date(at, "day")}</th>
								<td>{signed(added)}</td>
								<td>{signed(-removed)}</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</figure>
	);
}

function RunRow({
	time,
	name,
	detail,
	figure,
}: {
	time: ReactNode;
	name: string;
	detail: string;
	figure?: string;
}) {
	return (
		<li className="wl-run__row">
			<span className="wl-run__time">{time}</span>
			<span className="wl-run__what">
				<span className="wl-run__name">{name}</span>
				<span className="wl-run__detail">{detail}</span>
			</span>
			{figure ? <span className="wl-run__figure t-num">{figure}</span> : null}
		</li>
	);
}

/** This morning's jobs, as a timeline of what produced the board. */
function RunLog({ example }: { example: HowExample }) {
	const { daily, hourly, tracked } = example.jobs;
	return (
		<section className="wl-run" aria-labelledby="wl-run-h">
			<div className="wl-run__head">
				<h3 className="wl-run__h" id="wl-run-h">
					{m.landing_run_h()}
				</h3>
				<Badge icon="info">{m.landing_sample()}</Badge>
			</div>
			<ol className="wl-run__list">
				<RunRow
					time={m.landing_run_ongoing()}
					name={m.landing_run_discover()}
					detail={m.landing_run_discover_d()}
				/>
				<RunRow
					time={<time dateTime={daily.at}>{date(daily.at, "time")}</time>}
					name={m.landing_run_daily()}
					detail={m.landing_run_daily_d({
						min: number(Math.round(daily.durationSec / 60)),
					})}
					figure={m.landing_run_daily_n({
						n: number(daily.processed),
						total: number(tracked),
					})}
				/>
				<RunRow
					time={<time dateTime={hourly.at}>{date(hourly.at, "time")}</time>}
					name={m.landing_run_hourly()}
					detail={m.landing_run_hourly_d()}
					figure={m.landing_run_repos({ n: number(hourly.processed) })}
				/>
				<RunRow
					time={
						<span className="live">
							<span className="live__dot" aria-hidden="true" />
							<span>{m.ui_display_live_on()}</span>
						</span>
					}
					name={m.landing_run_live()}
					detail={m.landing_run_live_d()}
				/>
			</ol>
			<p className="wl-run__note">
				{m.landing_run_sample_note({
					n: number(example.sampleSize),
					total: number(tracked),
				})}
			</p>
		</section>
	);
}

/** The populated worked example: the subtraction, a month of it, and the day's jobs. */
function Populated({ example }: { example: HowExample }) {
	const snapshotAt = new Date(example.snapshotAt);
	const yesterday = new Date(snapshotAt.getTime() - day);
	const time = date(snapshotAt, "time");
	const result =
		example.netGain > 0 ? "up" : example.netGain < 0 ? "down" : "flat";
	return (
		<>
			{/* biome-ignore lint/a11y/useSemanticElements: a group of the calculation's terms, named as one. */}
			<div
				className="wl-eq"
				role="group"
				aria-label={m.landing_how_eq_label({ repo: example.repo })}
			>
				<Term
					figure={number(example.stars)}
					caption={m.landing_how_snap_today({
						date: date(snapshotAt, "day"),
						time,
					})}
				/>
				<span className="wl-eq__op" aria-hidden="true">
					−
				</span>
				<Term
					figure={number(example.stars - example.netGain)}
					caption={m.landing_how_snap_yesterday({
						date: date(yesterday, "day"),
						time,
					})}
				/>
				<span className="wl-eq__op" aria-hidden="true">
					=
				</span>
				<Term
					figure={signed(example.netGain)}
					caption={m.landing_how_result({ repo: example.repo })}
					className={cn("wl-eq__result", `is-${result}`)}
				/>
			</div>
			<p className="wl-eq__split">
				<span className="t-pos">
					{m.landing_how_gained_n({
						n: signed(example.netGain + example.unstarsToday),
					})}
				</span>{" "}
				<span className="t-neg">
					{m.landing_how_lost_n({ n: signed(-example.unstarsToday) })}
				</span>{" "}
				<span>
					{m.landing_how_split_tail({ net: signed(example.netGain) })}
				</span>
				<span className="wl-eq__sample">{` · ${m.landing_sample()}`}</span>
			</p>
			<FlowChart example={example} />
			<RunLog example={example} />
		</>
	);
}

/** Heights of the placeholder bars: a fixed set, so each carries its own name. */
const illustrationBars = [
	["a", 60],
	["b", 38],
	["c", 74],
	["d", 25],
	["e", 52],
	["f", 82],
	["g", 44],
	["h", 66],
	["i", 31],
	["j", 58],
] as const;

function IllustrationTerm({ result = false }: { result?: boolean }) {
	return (
		<div className={cn("wl-eq__term", result && "wl-eq__result is-flat")}>
			<span className="wl-ph wl-ph--big" />
			<span className="wl-ph wl-ph--line" />
		</div>
	);
}

/**
 * The same frames with neutral placeholder bars where the figures would be: no invented number
 * and no repository name. The explanation above and the prose of the jobs are the real content.
 */
function Illustration() {
	return (
		<>
			<p className="wl-ill__label">{m.landing_ill_label()}</p>
			{/* biome-ignore lint/a11y/useSemanticElements: a group of the calculation's terms, named as one. */}
			<div className="wl-eq" role="group" aria-label={m.landing_ill_label()}>
				<IllustrationTerm />
				<span className="wl-eq__op" aria-hidden="true">
					−
				</span>
				<IllustrationTerm />
				<span className="wl-eq__op" aria-hidden="true">
					=
				</span>
				<IllustrationTerm result />
			</div>
			<figure className="wl-flow" aria-hidden="true">
				<figcaption className="wl-flow__cap">
					<span className="wl-ph wl-ph--title" />
					<span className="wl-flow__legend">
						<span className="wl-key wl-key--up">{m.landing_how_gained()}</span>
						<span className="wl-key wl-key--down">{m.landing_how_lost()}</span>
					</span>
				</figcaption>
				<div className="wl-flow__plot wl-flow__plot--ill">
					{illustrationBars.map(([name, height]) => (
						<span
							key={name}
							className="wl-ph wl-flow__ph"
							style={{ height: `${height}%` }}
						/>
					))}
				</div>
			</figure>
			<section className="wl-run" aria-labelledby="wl-run-h">
				<div className="wl-run__head">
					<h3 className="wl-run__h" id="wl-run-h">
						{m.landing_run_h()}
					</h3>
				</div>
				<ol className="wl-run__list">
					<RunRow
						time={m.landing_run_ongoing()}
						name={m.landing_run_discover()}
						detail={m.landing_run_discover_d()}
					/>
					<RunRow
						time={<span className="wl-ph wl-ph--time" />}
						name={m.landing_run_daily()}
						detail={m.landing_run_daily_d_ill()}
					/>
					<RunRow
						time={<span className="wl-ph wl-ph--time" />}
						name={m.landing_run_hourly()}
						detail={m.landing_run_hourly_d()}
					/>
					<RunRow
						time={m.ui_display_live_on()}
						name={m.landing_run_live()}
						detail={m.landing_run_live_d()}
					/>
				</ol>
			</section>
		</>
	);
}

/** "How ranking works": the explanation, then the worked example or its illustration. */
export function HowSection({ example }: { example?: HowExample }) {
	return (
		<section className="wl-sec wl-how" id="wl-how" aria-labelledby="wl-how-h">
			<div className="wl-wrap">
				<div className="wl-sec__intro">
					<h2 className="wl-h2" id="wl-how-h">
						{m.landing_how_h2()}
					</h2>
					<p className="wl-lead">{m.landing_how_lead()}</p>
				</div>
				{example ? <Populated example={example} /> : <Illustration />}
			</div>
		</section>
	);
}
