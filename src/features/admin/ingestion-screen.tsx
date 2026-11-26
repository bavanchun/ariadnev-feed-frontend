import { AppLink } from "#/app/app-link";
import { Page, PageHeader } from "#/app/shell/page-header";
import { AreaChart } from "#/components/charts";
import { Icon } from "#/components/icon/icon";
import type { IconName } from "#/components/icon/icon-names";
import { Button } from "#/components/ui/actions";
import type { LiveStream } from "#/components/ui/display/live-indicator";
import { Table, Td, Th } from "#/components/ui/display/table";
import { Banner } from "#/components/ui/feedback/banner";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { compact, date, number, percent, relative } from "#/lib/format";
import {
	AdminLead,
	AdminPanel,
	count,
	EmptyCard,
	StatusBadge,
	type StatusKind,
} from "./admin-parts";
import { incidentTime, levelLabel, metricName, metricValue } from "./attention";
import {
	type Level,
	type MetricState,
	metricState,
	worstLevel,
} from "./health";
import type { IngestionView, MetricKey } from "./model";

/** What the screen asks for; each is a no-op in the kit. */
export type IngestionHandlers = {
	/** A real stream of pipeline ticks; without one no live label is shown. */
	live?: LiveStream;
	onRunJob?: (id: string) => void;
	onRetry?: (ids: string[]) => void;
	onDiscard?: (id: string) => void;
};

const levelKind = (level: Level): StatusKind => level;

function Section({
	id,
	title,
	sub,
	end,
	anchor,
	children,
}: {
	id: string;
	title: string;
	sub: string;
	end?: React.ReactNode;
	anchor?: string;
	children: React.ReactNode;
}) {
	const titleId = `adm-s-${id}`;
	return (
		<section className="adm-section" aria-labelledby={titleId} id={anchor}>
			<div className="adm-section__head">
				<div className="adm-section__titles">
					<h2 className="t-h4" id={titleId}>
						{title}
					</h2>
					<p className="t-sm t-muted">{sub}</p>
				</div>
				{end}
			</div>
			{children}
		</section>
	);
}

const yFormat = (key: MetricKey) => (value: number) => {
	if (key === "outboxLagSeconds") {
		return number(value, {
			style: "unit",
			unit: "second",
			unitDisplay: "short",
			maximumFractionDigits: 1,
		});
	}
	if (key === "errorRatePercent") return percent(value, { digits: 1 });
	return compact(value);
};

const duration = (sec: number) =>
	number(sec >= 90 ? Math.round(sec / 60) : sec, {
		style: "unit",
		unit: sec >= 90 ? "minute" : "second",
		unitDisplay: "short",
		maximumFractionDigits: 1,
	});

const stageText: Record<string, [() => string, () => string]> = {
	worker: [m.admin_ing_stage_worker, m.admin_ing_stage_worker_role],
	outbox: [m.admin_ing_stage_outbox, m.admin_ing_stage_outbox_role],
	broker: [m.admin_ing_stage_broker, m.admin_ing_stage_broker_role],
	consumers: [m.admin_ing_stage_consumers, m.admin_ing_stage_consumers_role],
};

/** How the pipeline is doing: its four stages, 24 hours of readings, the jobs and the dead letters. */
export function IngestionScreen({
	view,
	live,
	...handlers
}: { view: IngestionView } & IngestionHandlers) {
	const { now } = view;
	const states = view.metrics.map(metricState);
	const by = Object.fromEntries(states.map((x) => [x.def.key, x])) as Record<
		MetricKey,
		MetricState
	>;
	const degraded = view.jobs.filter((j) => j.status !== "ok");
	const jobsLevel: Level = degraded.length ? "warn" : "ok";
	const sourcesLevel: Level = view.failingSources ? "fail" : "ok";
	const deadLevel: Level = view.deadLetters.length ? "warn" : "ok";

	const stages: {
		key: string;
		icon: IconName;
		level: Level;
		metric: string;
	}[] = [
		{
			key: "worker",
			icon: "cpu",
			level: worstLevel([jobsLevel, sourcesLevel]),
			metric: [
				degraded.length
					? m.admin_ing_stage_worker_bad({
							n: number(view.jobs.length),
							bad: number(degraded.length),
						})
					: m.admin_ing_stage_worker_ok({ n: number(view.jobs.length) }),
				...(view.failingSources
					? [
							count(
								view.failingSources,
								m.admin_ov_health_sources_one,
								m.admin_ov_health_sources_other,
							),
						]
					: []),
			].join(" · "),
		},
		{
			key: "outbox",
			icon: "database",
			level: by.outboxLagSeconds.level,
			metric: m.admin_ing_stage_outbox_metric({
				lag: metricValue("outboxLagSeconds", by.outboxLagSeconds.value),
			}),
		},
		{
			key: "broker",
			icon: "server",
			level: worstLevel([by.queueDepth.level, deadLevel]),
			metric: m.admin_ing_stage_broker_metric({
				depth: metricValue("queueDepth", by.queueDepth.value),
				dead: number(view.deadLetters.length),
			}),
		},
		{
			key: "consumers",
			icon: "activity",
			level: worstLevel([by.consumerRate.level, by.errorRatePercent.level]),
			metric: m.admin_ing_stage_consumers_metric({
				rate: metricValue("consumerRate", by.consumerRate.value),
				err: metricValue("errorRatePercent", by.errorRatePercent.value),
			}),
		},
	];
	const worst = worstLevel(stages.map((s) => s.level));
	const issues = stages.filter(
		(s) => s.level === "warn" || s.level === "fail",
	).length;
	const lead =
		worst === "fail"
			? count(issues, m.admin_ing_lead_fail_one, m.admin_ing_lead_fail_other)
			: worst === "warn"
				? count(issues, m.admin_ing_lead_warn_one, m.admin_ing_lead_warn_other)
				: worst === "recovered"
					? m.admin_ov_health_verdict_recovered({
							time: view.incident
								? date(view.hours[view.incident.hourIndex] ?? now, "time")
								: "",
						})
					: m.admin_ing_lead_ok();
	const xLabels = view.hours.map((h) => date(h, "time"));

	return (
		<Page width="wide" className="adm">
			<PageHeader
				title={m.common_route_admin_ingestion()}
				description={<AdminLead live={live}>{lead}</AdminLead>}
			/>
			<div className="adm-host">
				<Section
					id="pipeline"
					title={m.admin_ing_pipeline_title()}
					sub={m.admin_ing_pipeline_sub()}
				>
					<ol
						className="adm-pipeline"
						aria-label={m.admin_ing_pipeline_label()}
					>
						{stages.map((stage, i) => {
							const [name, role] = stageText[stage.key] as [
								() => string,
								() => string,
							];
							return (
								<li key={stage.key} className="adm-stage">
									<div className="adm-stage__head">
										<span className="adm-stage__icon" aria-hidden="true">
											<Icon name={stage.icon} size={18} />
										</span>
										<h3 className="adm-stage__name">{name()}</h3>
									</div>
									<p className="adm-stage__role">{role()}</p>
									<span className="adm-stage__metric t-num">
										{stage.metric}
									</span>
									<span className="adm-stage__level">
										<StatusBadge kind={levelKind(stage.level)}>
											{levelLabel[stage.level]()}
										</StatusBadge>
									</span>
									{i < stages.length - 1 ? (
										<span className="adm-stage__arrow" aria-hidden="true">
											<Icon name="arrow-right" size={16} />
										</span>
									) : null}
								</li>
							);
						})}
					</ol>
				</Section>
				<Section
					id="charts"
					title={m.admin_ing_charts_title()}
					sub={m.admin_ing_charts_sub()}
				>
					<div className="stack adm-charts-stack">
						{view.incident ? (
							<Banner
								tone="neutral"
								icon="history"
								title={m.admin_ing_incident_title({
									time: incidentTime(view),
								})}
								text={view.incident.summary}
							/>
						) : null}
						<div className="adm-charts">
							{states.map((x) => {
								const key = x.def.key;
								const name = metricName[key]();
								return (
									<AdminPanel
										key={key}
										id={`chart-${key}`}
										title={name}
										end={
											<StatusBadge kind={levelKind(x.level)}>
												{levelLabel[x.level]()}
											</StatusBadge>
										}
										subtitle={
											<>
												{(x.def.low
													? m.admin_ing_chart_threshold_low
													: m.admin_ing_chart_threshold)({
													value: metricValue(key, x.def.warn),
												})}
												{" · "}
												{m.admin_ing_chart_now()}{" "}
												<span className="t-num">
													{metricValue(key, x.value)}
												</span>
												{x.peakIndex >= 0
													? ` · ${(x.def.low
															? m.admin_ov_glance_low
															: m.admin_ov_glance_peak)({
															value: metricValue(key, x.peak),
															time: date(
																view.hours[x.peakIndex] ?? now,
																"time",
															),
														})}`
													: ""}
											</>
										}
									>
										<div className={cn(`adm-lvl--${x.level}`)}>
											<AreaChart
												series={[{ name, values: x.series, colour: 0 }]}
												xLabels={xLabels}
												height={180}
												yTicks={3}
												title={m.admin_ing_chart_title({ metric: name })}
												formatY={yFormat(key)}
												formatValue={(v) => metricValue(key, v)}
											/>
										</div>
									</AdminPanel>
								);
							})}
						</div>
					</div>
				</Section>
				<Section
					id="jobs"
					title={m.admin_ing_jobs_title()}
					sub={m.admin_ing_jobs_sub()}
				>
					<div className="adm-wide-only">
						<Table
							caption={m.admin_ing_jobs_title()}
							className="adm-tbl adm-jobs-wrap"
						>
							<thead>
								<tr>
									<Th>{m.admin_ing_jobs_col_job()}</Th>
									<Th>{m.admin_col_status()}</Th>
									<Th>{m.admin_ing_jobs_col_last_run()}</Th>
									<Th numeric>{m.admin_ing_jobs_col_duration()}</Th>
									<Th numeric>{m.admin_ing_jobs_col_processed()}</Th>
									<Th shrink>
										<span className="sr-only">{m.admin_col_actions()}</span>
									</Th>
								</tr>
							</thead>
							<tbody>
								{view.jobs.map((job) => (
									<tr key={job.id}>
										<th scope="row" className="adm-job-name">
											<JobName job={job} failing={view.failingSources} />
										</th>
										<Td>
											<JobStatus status={job.status} />
										</Td>
										<Td className="adm-nowrap t-secondary">
											<time
												dateTime={job.lastRun}
												title={date(job.lastRun, "datetime")}
											>
												{relative(job.lastRun, { now })}
											</time>
										</Td>
										<Td numeric>{duration(job.durationSec)}</Td>
										<Td numeric>{number(job.processed)}</Td>
										<Td shrink>
											<Button
												size="sm"
												variant="ghost"
												iconStart="play"
												aria-label={m.admin_ing_jobs_run_label({
													name: job.name,
												})}
												onClick={() => handlers.onRunJob?.(job.id)}
											>
												{m.admin_ing_jobs_run()}
											</Button>
										</Td>
									</tr>
								))}
							</tbody>
						</Table>
					</div>
					<ul
						className="adm-cards adm-narrow-only"
						aria-label={m.admin_ing_jobs_title()}
					>
						{view.jobs.map((job) => (
							<li key={job.id} className="adm-card" data-id={job.id}>
								<div className="adm-card__head">
									<div className="adm-card__title">
										<div className="adm-card__lines adm-job-name">
											<JobName job={job} failing={view.failingSources} />
										</div>
									</div>
									<div className="adm-card__state">
										<JobStatus status={job.status} />
										<div className="adm-card__action">
											<Button
												size="sm"
												variant="ghost"
												iconStart="play"
												aria-label={m.admin_ing_jobs_run_label({
													name: job.name,
												})}
												onClick={() => handlers.onRunJob?.(job.id)}
											>
												{m.admin_ing_jobs_run()}
											</Button>
										</div>
									</div>
								</div>
								<dl className="adm-card__facts">
									<div>
										<dt>{m.admin_ing_jobs_col_last_run()}</dt>
										<dd>
											<time dateTime={job.lastRun}>
												{relative(job.lastRun, { now })}
											</time>
										</dd>
									</div>
									<div>
										<dt>{m.admin_ing_jobs_col_duration()}</dt>
										<dd>
											<span className="t-num">{duration(job.durationSec)}</span>
										</dd>
									</div>
									<div>
										<dt>{m.admin_ing_jobs_col_processed()}</dt>
										<dd>
											<span className="t-num">{number(job.processed)}</span>
										</dd>
									</div>
								</dl>
							</li>
						))}
					</ul>
				</Section>
				<Section
					id="dead"
					anchor="dead-letters"
					title={m.admin_ing_dead_title()}
					sub={m.admin_ing_dead_sub()}
					end={
						<Button
							size="sm"
							iconStart="refresh"
							disabled={!view.deadLetters.length}
							onClick={() =>
								handlers.onRetry?.(view.deadLetters.map((d) => d.id))
							}
						>
							{m.admin_ing_dead_retry_all()}
						</Button>
					}
				>
					{view.deadLetters.length ? (
						<>
							<div className="adm-wide-only">
								<Table
									caption={m.admin_ing_dead_title()}
									className="adm-tbl adm-dead-wrap"
								>
									<thead>
										<tr>
											<Th>{m.admin_ing_dead_col_message()}</Th>
											<Th>{m.admin_ing_dead_col_source()}</Th>
											<Th>{m.admin_ing_dead_col_error()}</Th>
											<Th numeric>{m.admin_ing_dead_col_attempts()}</Th>
											<Th>{m.admin_ing_dead_col_first()}</Th>
											<Th shrink>
												<span className="sr-only">{m.admin_col_actions()}</span>
											</Th>
										</tr>
									</thead>
									<tbody>
										{view.deadLetters.map((d) => (
											<tr key={d.id} data-id={d.id}>
												<Td>
													<DeadMessage d={d} />
												</Td>
												<Td>{d.source}</Td>
												<Td className="adm-dead-error">
													<span className="t-mono">{d.error}</span>
												</Td>
												<Td numeric>{number(d.attempts)}</Td>
												<Td className="adm-nowrap t-secondary">
													<time
														dateTime={d.firstFailed}
														title={date(d.firstFailed, "datetime")}
													>
														{relative(d.firstFailed, { now })}
													</time>
												</Td>
												<Td shrink>
													<DeadActions d={d} handlers={handlers} />
												</Td>
											</tr>
										))}
									</tbody>
								</Table>
							</div>
							<ul
								className="adm-cards adm-narrow-only"
								aria-label={m.admin_ing_dead_title()}
							>
								{view.deadLetters.map((d) => (
									<li key={d.id} className="adm-card" data-id={d.id}>
										<div className="adm-card__head">
											<div className="adm-card__title">
												<DeadMessage d={d} />
											</div>
											<div className="adm-card__state">
												<div className="adm-card__action">
													<DeadActions d={d} handlers={handlers} />
												</div>
											</div>
										</div>
										<dl className="adm-card__facts">
											<div>
												<dt>{m.admin_ing_dead_col_source()}</dt>
												<dd>{d.source}</dd>
											</div>
											<div>
												<dt>{m.admin_ing_dead_col_attempts()}</dt>
												<dd>
													<span className="t-num">{number(d.attempts)}</span>
												</dd>
											</div>
											<div>
												<dt>{m.admin_ing_dead_col_first()}</dt>
												<dd>
													<time dateTime={d.firstFailed}>
														{relative(d.firstFailed, { now })}
													</time>
												</dd>
											</div>
											<div className="adm-card__wide">
												<dt>{m.admin_ing_dead_col_error()}</dt>
												<dd>
													<span className="t-mono adm-dead-errtext">
														{d.error}
													</span>
												</dd>
											</div>
										</dl>
									</li>
								))}
							</ul>
						</>
					) : (
						<div className="card">
							<EmptyCard
								icon="check-circle"
								title={m.admin_ing_dead_empty_title()}
								text={m.admin_ing_dead_empty_text()}
							/>
						</div>
					)}
				</Section>
			</div>
		</Page>
	);
}

function JobName({
	job,
	failing,
}: {
	job: IngestionView["jobs"][number];
	failing: number;
}) {
	return (
		<>
			{job.name}
			{job.id === "rss-poll" && failing ? (
				<AppLink className="adm-job-note" href="/admin/sources?status=failing">
					{count(
						failing,
						m.admin_ing_jobs_failing_sources_one,
						m.admin_ing_jobs_failing_sources_other,
					)}
				</AppLink>
			) : null}
		</>
	);
}

function JobStatus({ status }: { status: "ok" | "degraded" }) {
	return status === "ok" ? (
		<StatusBadge kind="ok">{m.admin_ing_jobs_ok()}</StatusBadge>
	) : (
		<StatusBadge kind="warn">{m.admin_ing_jobs_degraded()}</StatusBadge>
	);
}

function DeadMessage({ d }: { d: IngestionView["deadLetters"][number] }) {
	return (
		<div className="adm-dead-msg">
			<span className="t-mono adm-dead-type">{d.type}</span>
			<span className="t-mono t-caption adm-dead-id" title={d.msgId}>
				{d.msgId}
			</span>
		</div>
	);
}

function DeadActions({
	d,
	handlers,
}: {
	d: IngestionView["deadLetters"][number];
	handlers: IngestionHandlers;
}) {
	return (
		<div className="adm-row-actions">
			<Button
				size="sm"
				iconStart="refresh"
				aria-label={m.admin_ing_dead_retry_label({ id: d.msgId })}
				onClick={() => handlers.onRetry?.([d.id])}
			>
				{m.admin_ing_dead_retry()}
			</Button>
			<Button
				size="sm"
				variant="danger-ghost"
				iconStart="trash"
				aria-label={m.admin_ing_dead_discard_label({ id: d.msgId })}
				onClick={() => handlers.onDiscard?.(d.id)}
			>
				{m.admin_ing_dead_discard()}
			</Button>
		</div>
	);
}
