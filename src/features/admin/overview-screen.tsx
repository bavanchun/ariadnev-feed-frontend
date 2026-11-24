import { useState } from "react";
import { AppLink } from "#/app/app-link";
import { Page, PageHeader } from "#/app/shell/page-header";
import { Sparkline } from "#/components/charts";
import { Icon } from "#/components/icon/icon";
import type { IconName } from "#/components/icon/icon-names";
import { Button, buttonVariants } from "#/components/ui/actions";
import { KbdCombo } from "#/components/ui/display/kbd";
import { List, ListRow } from "#/components/ui/display/list";
import type { LiveStream } from "#/components/ui/display/live-indicator";
import { Progress } from "#/components/ui/display/progress";
import { Table, Td, Th } from "#/components/ui/display/table";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { date, number, relative } from "#/lib/format";
import {
	AdminLead,
	AdminPanel,
	actionLabel,
	count,
	EmptyCard,
	resultLabel,
	StatusBadge,
	type StatusKind,
	UserChip,
} from "./admin-parts";
import {
	type AttentionItem,
	attentionItems,
	attentionSummary,
	failingTimes,
	incidentTime,
	levelLabel,
	metricName,
	metricValue,
	relMid,
	type Severity,
} from "./attention";
import { type Level, metricState, worstLevel } from "./health";
import type { OverviewView } from "./model";

const severityIcon: Record<Severity, IconName> = {
	fail: "alert-circle",
	warn: "alert-triangle",
	info: "info",
};
const severityLabel: Record<Severity, () => string> = {
	fail: m.admin_sev_fail,
	warn: m.admin_sev_warn,
	info: m.admin_sev_info,
};

const levelKind = (level: Level): StatusKind => level;

function AttentionRow({ item }: { item: AttentionItem }) {
	return (
		<li
			className={cn("adm-attn__item", `adm-sev--${item.severity}`)}
			data-key={item.key}
		>
			<span className="adm-attn__glyph" aria-hidden="true">
				<Icon name={severityIcon[item.severity]} size={18} />
			</span>
			<div className="adm-attn__main">
				<h3 className="adm-attn__title">{item.title}</h3>
				{item.detail ? <p className="adm-attn__detail">{item.detail}</p> : null}
				<p className="adm-attn__meta">
					<span className="adm-attn__sev">
						{severityLabel[item.severity]()}
					</span>
					{item.meta ? <span>{item.meta}</span> : null}
				</p>
			</div>
			<div className="adm-attn__action">
				<AppLink
					className={buttonVariants({
						variant: item.severity === "fail" ? "primary" : "secondary",
						size: "sm",
					})}
					href={item.action.href}
				>
					{item.action.label}
					<Icon name="arrow-right" size={14} />
				</AppLink>
			</div>
		</li>
	);
}

/** The attention list: critical and warning items lead; waiting decisions fold under one disclosure. */
function AttentionList({ items }: { items: AttentionItem[] }) {
	const urgent = items.filter((item) => item.severity !== "info");
	const info = items.filter((item) => item.severity === "info");
	// Only a choice the admin made is remembered, never the default.
	const [chosen, setChosen] = useState<boolean | null>(null);
	if (!items.length) {
		return (
			<EmptyCard
				icon="check-circle"
				title={m.admin_ov_attn_empty_title()}
				text={m.admin_ov_attn_empty_text()}
			/>
		);
	}
	const open = chosen ?? !urgent.length;
	return (
		<>
			{urgent.length ? (
				<ul className="adm-attn" data-sev-group="urgent">
					{urgent.map((item) => (
						<AttentionRow key={item.key} item={item} />
					))}
				</ul>
			) : null}
			{info.length ? (
				<details
					className="adm-attn__more"
					data-sev-group="info"
					open={open}
					onToggle={(event) => {
						const next = event.currentTarget.open;
						if (next !== open) setChosen(next);
					}}
				>
					<summary className="adm-attn__summary">
						<Icon name="chevron-right" size={16} />
						<span className="adm-attn__summary-label">
							{m.admin_ov_attn_info({ n: number(info.length) })}
						</span>
						<span className="adm-attn__summary-hint">
							{m.admin_ov_attn_info_hint()}
						</span>
					</summary>
					<ul className="adm-attn">
						{info.map((item) => (
							<AttentionRow key={item.key} item={item} />
						))}
					</ul>
				</details>
			) : null}
		</>
	);
}

function HealthCheck({
	level,
	name,
	detail,
}: {
	level: Level;
	name: string;
	detail: string;
}) {
	return (
		<li className="adm-health__row">
			<div className="adm-health__main">
				<span className="adm-health__name">{name}</span>
				<span className="adm-health__detail">{detail}</span>
			</div>
			<StatusBadge kind={levelKind(level)}>{levelLabel[level]()}</StatusBadge>
		</li>
	);
}

/** The health panel: a verdict, the three checks, then the four readings with their worst point. */
function HealthPanel({ view }: { view: OverviewView }) {
	const { sources, jobs, deadLetters } = view;
	const states = view.metrics.map(metricState);
	const sourcesLevel: Level = sources.failing.length ? "fail" : "ok";
	const jobsLevel: Level = jobs.degraded.length ? "warn" : "ok";
	const deadLevel: Level = deadLetters.count ? "warn" : "ok";
	const level = worstLevel([
		sourcesLevel,
		jobsLevel,
		deadLevel,
		...states.map((x) => x.level),
	]);

	const issues: string[] = [];
	if (sourcesLevel !== "ok") {
		issues.push(
			count(
				sources.failing.length,
				m.admin_ov_health_sources_one,
				m.admin_ov_health_sources_other,
			),
		);
	}
	if (jobsLevel !== "ok") {
		issues.push(
			count(
				jobs.degraded.length,
				m.admin_ov_health_jobs_one,
				m.admin_ov_health_jobs_other,
			),
		);
	}
	for (const x of states) {
		if (x.level === "warn" || x.level === "fail") {
			// Metric names sit mid-sentence in the verdict: their first letter is lower-case.
			const name = metricName[x.def.key]();
			issues.push(name.charAt(0).toLocaleLowerCase() + name.slice(1));
		}
	}
	if (deadLevel !== "ok") {
		issues.push(
			count(
				deadLetters.count,
				m.admin_ov_health_dead_one,
				m.admin_ov_health_dead_other,
			),
		);
	}
	const verdict =
		level === "fail"
			? m.admin_ov_health_verdict_fail({ issues: issues.join(", ") })
			: level === "warn"
				? m.admin_ov_health_verdict_warn({ issues: issues.join(", ") })
				: level === "recovered"
					? m.admin_ov_health_verdict_recovered({ time: incidentTime(view) })
					: m.admin_ov_health_verdict_ok();

	const sourcesDetail = sources.failing.length
		? [
				m.admin_ov_health_sources_count({
					n: number(sources.failing.length),
					total: number(sources.fetching),
				}),
				...failingTimes(view),
			].join(" · ")
		: m.admin_ov_health_sources_ok({ total: number(sources.fetching) });

	return (
		<div className="stack adm-glance">
			<div className="stack adm-health-panel">
				<p
					className={cn(
						"adm-health__verdict",
						`adm-sev--${level === "recovered" ? "info" : level}`,
					)}
				>
					<StatusBadge kind={levelKind(level)}>
						{levelLabel[level]()}
					</StatusBadge>
					<span>{verdict}</span>
				</p>
				<ul className="adm-health" aria-label={m.admin_ov_health_checks()}>
					<HealthCheck
						level={sourcesLevel}
						name={m.admin_ov_health_sources_name()}
						detail={sourcesDetail}
					/>
					<HealthCheck
						level={jobsLevel}
						name={m.admin_ov_health_jobs_name()}
						detail={
							jobs.degraded.length
								? m.admin_ov_glance_jobs_degraded({
										ok: number(jobs.total - jobs.degraded.length),
										bad: number(jobs.degraded.length),
										names: jobs.degraded.map((j) => j.name).join(", "),
									})
								: m.admin_ov_glance_jobs_ok({ n: number(jobs.total) })
						}
					/>
					<HealthCheck
						level={deadLevel}
						name={m.admin_ov_health_dead_name()}
						detail={
							deadLetters.count && deadLetters.oldest
								? count(
										deadLetters.count,
										(v) =>
											m.admin_ov_health_dead_bad_one({
												...v,
												time: relMid(deadLetters.oldest as string, view.now),
											}),
										(v) =>
											m.admin_ov_health_dead_bad_other({
												...v,
												time: relMid(deadLetters.oldest as string, view.now),
											}),
									)
								: m.admin_ov_health_dead_ok()
						}
					/>
				</ul>
				<Table
					caption={m.admin_ov_glance_caption()}
					compact
					className="adm-readouts-wrap"
				>
					<thead>
						<tr>
							<Th>{m.admin_ov_glance_metric()}</Th>
							<Th numeric>{m.admin_ov_glance_now()}</Th>
							<Th className="adm-hide-xs">{m.admin_ov_glance_trend()}</Th>
						</tr>
					</thead>
					<tbody>
						{states.map((x) => {
							const key = x.def.key;
							const name = metricName[key]();
							// The line takes the colour of the reading's state now, never the series index.
							const series = [...x.series.slice(1), x.value];
							return (
								<tr key={key} data-metric={key}>
									<th scope="row">
										<div className="adm-readout__name">
											<span>{name}</span>
											<StatusBadge kind={levelKind(x.level)}>
												{levelLabel[x.level]()}
											</StatusBadge>
										</div>
									</th>
									<Td numeric>
										<div className="adm-readout__now">
											<span className="adm-readout__value">
												{metricValue(key, x.value)}
											</span>
											<span className="adm-readout__sub">
												{(x.def.low
													? m.admin_ing_chart_threshold_low
													: m.admin_ing_chart_threshold)({
													value: metricValue(key, x.def.warn),
												})}
											</span>
										</div>
									</Td>
									<Td className="adm-hide-xs adm-readout__trend">
										<div className="adm-readout__trendbox">
											<span
												className={cn(
													"adm-readout__spark",
													`adm-lvl--${x.level}`,
												)}
											>
												<Sparkline
													values={series}
													width={92}
													height={24}
													colour={0}
													label={m.admin_ov_glance_trend_label({
														metric: name,
													})}
												/>
											</span>
											<span className="adm-readout__sub">
												{x.peakIndex >= 0
													? (x.def.low
															? m.admin_ov_glance_low
															: m.admin_ov_glance_peak)({
															value: metricValue(key, x.peak),
															time: view.hours[x.peakIndex]
																? date(
																		view.hours[x.peakIndex] as string,
																		"time",
																	)
																: "",
														})
													: ""}
											</span>
										</div>
									</Td>
								</tr>
							);
						})}
					</tbody>
				</Table>
			</div>
			<div className="stack adm-coverage">
				<div className="spread t-sm">
					<span className="t-secondary">{m.admin_ov_glance_snapshots()}</span>
					<span className="t-num">
						{m.admin_ov_glance_snapshots_value({
							done: number(view.coverage.done),
							total: number(view.coverage.total),
						})}
					</span>
				</div>
				<Progress
					className="adm-progress-neutral"
					label={m.admin_ov_glance_snapshots()}
					value={
						view.coverage.total
							? Math.round((view.coverage.done / view.coverage.total) * 1000) /
								10
							: 0
					}
				/>
			</div>
		</div>
	);
}

function Shortcut({
	href,
	icon,
	title,
	meta,
}: {
	href: string;
	icon: IconName;
	title: string;
	meta: string;
}) {
	return (
		<ListRow
			href={href}
			start={
				<span className="adm-shortcut__icon" aria-hidden="true">
					<Icon name={icon} size={18} />
				</span>
			}
			title={title}
			meta={meta}
			end={<Icon name="chevron-right" size={16} />}
		/>
	);
}

/** Is anything wrong, and what needs me? Writes go through the handler props, which the kit leaves as no-ops. */
export function OverviewScreen({
	view,
	onRefresh,
	live,
}: {
	view: OverviewView;
	onRefresh?: () => void;
	live?: LiveStream;
}) {
	const items = attentionItems(view);
	const day = date(`${view.digest.day}T12:00:00+07:00`, "day");
	return (
		<Page width="wide" className="adm">
			<PageHeader
				title={m.common_route_admin()}
				description={
					<AdminLead live={live}>{attentionSummary(items)}</AdminLead>
				}
				actions={
					<Button iconStart="refresh" onClick={onRefresh}>
						{m.admin_ov_refresh()}
					</Button>
				}
			/>
			<div className="adm-overview">
				<AdminPanel
					id="attn"
					title={m.admin_ov_attn_title()}
					subtitle={m.admin_ov_attn_sub()}
					flush
				>
					<AttentionList items={items} />
				</AdminPanel>
				<div className="adm-overview__row">
					<AdminPanel
						id="glance"
						title={m.admin_ov_glance_title()}
						subtitle={m.admin_ov_glance_sub()}
						end={
							<AppLink
								className={buttonVariants({ variant: "ghost", size: "sm" })}
								href="/admin/ingestion"
							>
								{m.admin_ov_glance_open()}
								<Icon name="arrow-right" size={14} />
							</AppLink>
						}
					>
						<HealthPanel view={view} />
					</AdminPanel>
					<AdminPanel id="shortcuts" title={m.admin_ov_short_title()} flush>
						<List className="adm-shortcuts">
							<Shortcut
								href="/admin/moderation"
								icon="flag"
								title={m.admin_ov_short_mod()}
								meta={m.admin_ov_short_mod_meta({
									n: number(view.moderation.open),
								})}
							/>
							<Shortcut
								href="/admin/sources?add=1"
								icon="plus"
								title={m.admin_ov_short_add()}
								meta={m.admin_ov_short_add_meta()}
							/>
							<Shortcut
								href="/admin/digests"
								icon="calendar"
								title={m.admin_ov_short_digest({ date: day })}
								meta={digestStatus[view.digest.status]()}
							/>
							<Shortcut
								href="/admin/users"
								icon="users"
								title={m.admin_ov_short_users()}
								meta={m.admin_ov_short_users_meta({
									admins: number(view.users.admins),
									suspended: number(view.users.suspended),
								})}
							/>
							<Shortcut
								href="/admin/api"
								icon="zap"
								title={m.admin_ov_short_api()}
								meta={m.admin_ov_short_api_meta({
									n: number(view.keys.length),
								})}
							/>
						</List>
						<p className="adm-palette-hint t-caption">
							{m.admin_ov_short_palette()} <KbdCombo keys={["mod", "K"]} />
						</p>
					</AdminPanel>
				</div>
				<AdminPanel
					id="recent"
					title={m.admin_ov_recent_title()}
					flush
					end={
						<AppLink
							className={buttonVariants({ variant: "ghost", size: "sm" })}
							href="/admin/audit"
						>
							{m.admin_ov_recent_all()}
							<Icon name="arrow-right" size={14} />
						</AppLink>
					}
				>
					{view.recent.length ? (
						<List divided className="adm-recent">
							{view.recent.map((entry) => (
								<ListRow
									key={entry.id}
									start={<UserChip actor={entry.actor} size="sm" />}
									title={
										<span className="adm-recent__line">
											<span className="t-strong">
												{actionLabel(entry.action)}
											</span>{" "}
											<span className="t-mono t-secondary">{entry.target}</span>
										</span>
									}
									meta={`${entry.actor?.name ?? m.admin_audit_system()} · ${relative(entry.at, { now: view.now })}`}
									end={
										entry.result !== "success" ? (
											<StatusBadge
												kind={entry.result === "denied" ? "blocked" : "fail"}
											>
												{resultLabel[entry.result]()}
											</StatusBadge>
										) : undefined
									}
								/>
							))}
						</List>
					) : (
						<EmptyCard
							icon="history"
							title={m.admin_audit_empty_title()}
							text={m.admin_audit_empty_text()}
						/>
					)}
				</AdminPanel>
			</div>
		</Page>
	);
}

const digestStatus = {
	draft: m.admin_digest_status_draft,
	scheduled: m.admin_digest_status_scheduled,
	published: m.admin_digest_status_published,
};
