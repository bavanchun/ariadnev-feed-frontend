import { useLocation } from "@tanstack/react-router";
import { useState } from "react";
import { signInHref } from "#/app/access";
import { AppLink } from "#/app/app-link";
import { useNow } from "#/app/clock";
import { Page } from "#/app/shell/page-header";
import { AreaChart, Sparkline } from "#/components/charts";
import { Icon } from "#/components/icon/icon";
import { Button, buttonVariants } from "#/components/ui/actions";
import { Badge } from "#/components/ui/display/badge";
import { Breadcrumbs } from "#/components/ui/display/breadcrumbs";
import {
	Card,
	CardBody,
	CardHeader,
	CardTitle,
} from "#/components/ui/display/card";
import { changeColour } from "#/components/ui/display/colour-policy";
import { Stat } from "#/components/ui/display/stat";
import { Segmented } from "#/components/ui/inputs";
import { EmptyState } from "#/components/ui/states/empty-state";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { date, number, percent, relative, signed } from "#/lib/format";
import { useSession } from "#/lib/query/session";
import { changeClass } from "../core-screens/change-class";
import "../core-screens/core.css";
import { messageSlots } from "../core-screens/message-slots";
import { RankChange } from "../core-screens/rank-change";
import { RepoName } from "../core-screens/repo-name";
import { LanguageBadge, SourceBadge } from "../core-screens/source-badge";
import { MicroChart, microDay, microHeight } from "./micro-chart";
import type { RepositoryView, StarFlowDay } from "./repo-model";
import "./repo.css";

type Range = 30 | 90;
type Measure = "total" | "gained";

const dayMs = 86_400_000;

const lost = (value: number) => signed(-value);

function Gain({ value }: { value: number }) {
	return (
		<span className={cn("t-num", changeClass(value))}>{signed(value)}</span>
	);
}

/** The share a gain makes of the stars the repository had before it. */
const growthOf = (stars: number, gain: number) => {
	const base = stars - gain;
	return base > 0 ? (gain / base) * 100 : 0;
};

/** The labels of the last `count` days, the last being `endsOn`. */
const dayLabels = (endsOn: string, count: number) => {
	const end = Date.parse(endsOn);
	return Array.from({ length: count }, (_, index) =>
		date(end - (count - 1 - index) * dayMs, "day"),
	);
};

/** The stars one repository gained and lost each day, as bars on one scale with the net as a tick. */
function FlowChart({ view }: { view: RepositoryView }) {
	const flow: StarFlowDay[] = view.flow;
	const days = flow.length;
	const labels = dayLabels(view.endsOn, days);
	const up = Math.max(1, ...flow.map((day) => day.added));
	const down = Math.max(1, ...flow.map((day) => day.removed));
	// One scale above and below zero: unstars are drawn as small as they really are.
	const scale = microHeight / (up + down);
	const base = up * scale;
	const basePct = (base / microHeight) * 100;
	const yLabels = [
		{ at: 0, text: signed(up) },
		{ at: basePct, text: "0" },
		...(100 - basePct >= 14 ? [{ at: 100, text: lost(down) }] : []),
	];
	const title = m.core_repo_flow_title({ name: view.id });
	return (
		<MicroChart
			className="core-flow"
			title={title}
			days={days}
			yLabels={yLabels}
			xLabels={[labels[0] ?? "", m.core_micro_today()]}
			legend={
				<div className="core-micro__legend">
					<span className="core-key core-key--up">
						{m.core_repo_flow_new()}
					</span>
					<span className="core-key core-key--down">
						{m.core_repo_flow_lost()}
					</span>
					<span className="core-key core-key--net">
						{m.core_repo_flow_net()}
					</span>
				</div>
			}
			readout={(index) => {
				const day = flow[index];
				if (!day) return null;
				return messageSlots(
					(markers) =>
						m.core_repo_flow_day({ day: labels[index] ?? "", ...markers }),
					{
						gained: <Gain value={day.added} />,
						lost: <Gain value={-day.removed} />,
						net: <Gain value={day.added - day.removed} />,
					},
				);
			}}
			table={{
				caption: title,
				headers: [
					m.charts_point(),
					m.core_repo_flow_new(),
					m.core_repo_flow_lost(),
					m.core_repo_flow_net(),
				],
				rows: flow.map((day, index) => [
					labels[index] ?? "",
					signed(day.added),
					lost(day.removed),
					signed(day.added - day.removed),
				]),
			}}
		>
			{flow.map((day, index) => {
				const x = index * microDay + 2;
				const net = base - (day.added - day.removed) * scale;
				return (
					<g key={labels[index]}>
						<rect
							className="core-flow__up"
							x={x}
							width={6}
							y={base - day.added * scale}
							height={Math.max(0.8, day.added * scale)}
						/>
						<rect
							className="core-flow__down"
							x={x}
							width={6}
							y={base}
							height={Math.max(0.8, day.removed * scale)}
						/>
						<line
							className="core-flow__net"
							x1={x - 1.5}
							x2={x + 7.5}
							y1={net}
							y2={net}
						/>
					</g>
				);
			})}
			<line
				className="core-micro__zero"
				x1={0}
				x2={days * microDay}
				y1={base}
				y2={base}
			/>
		</MicroChart>
	);
}

/** The weekly place as a step line: flat while it holds, a riser on the day it changes. */
function RankSteps({ view }: { view: RepositoryView }) {
	const ranks = view.rankHistory;
	const days = ranks.length;
	const best = Math.min(...ranks);
	const worst = Math.max(...ranks);
	const hi = Math.max(best + 1, worst);
	const pad = 8;
	const y = (value: number) =>
		pad + ((value - best) / (hi - best)) * (microHeight - pad * 2);
	const labels = dayLabels(view.endsOn, days);
	const title = m.core_repo_rank_title({ name: view.id });
	const yLabels = [
		{ at: y(best), text: `#${best}` },
		...(hi !== best ? [{ at: y(hi), text: `#${hi}` }] : []),
	];
	const grid = Array.from({ length: hi - best + 1 }, (_, i) => best + i);
	return (
		<MicroChart
			className="core-steps"
			title={title}
			days={days}
			yLabels={yLabels}
			xLabels={[labels[0] ?? "", m.core_micro_today()]}
			legend={
				<div className="core-micro__legend">
					<span className="core-key core-key--up">{m.core_repo_rank_up()}</span>
					<span className="core-key core-key--down">
						{m.core_repo_rank_down()}
					</span>
				</div>
			}
			readout={(index) => {
				const rank = ranks[index] ?? 0;
				const moved = index > 0 ? (ranks[index - 1] ?? rank) - rank : 0;
				const day = m.core_repo_rank_day({
					day: labels[index] ?? "",
					n: rank,
					total: number(view.rank.ranked),
				});
				return moved > 0
					? `${day} · ${m.core_repo_rank_moved_up({ n: moved })}`
					: moved < 0
						? `${day} · ${m.core_repo_rank_moved_down({ n: -moved })}`
						: day;
			}}
			table={{
				caption: title,
				headers: [m.charts_point(), m.core_repo_weekly_rank()],
				rows: ranks.map((rank, index) => [labels[index] ?? "", `#${rank}`]),
			}}
		>
			{grid.map((value) => (
				<line
					key={value}
					className="core-micro__grid"
					x1={0}
					x2={days * microDay}
					y1={y(value)}
					y2={y(value)}
				/>
			))}
			{ranks.map((rank, index) => {
				const previous = ranks[index - 1];
				return (
					<g key={labels[index]}>
						<line
							className="core-step__flat"
							x1={index * microDay}
							x2={(index + 1) * microDay}
							y1={y(rank)}
							y2={y(rank)}
						/>
						{previous !== undefined && previous !== rank ? (
							<line
								className={cn("core-step__rise", changeClass(previous - rank))}
								x1={index * microDay}
								x2={index * microDay}
								y1={y(previous)}
								y2={y(rank)}
							/>
						) : null}
					</g>
				);
			})}
		</MicroChart>
	);
}

/** A repository's own screen: who it is, its figures, and what happened to it lately. */
export function RepositoryScreen({ view }: { view: RepositoryView }) {
	const session = useSession();
	const location = useLocation();
	const here = `${location.pathname}${location.searchStr}`;
	const now = useNow();
	const [range, setRange] = useState<Range>(90);
	const [measure, setMeasure] = useState<Measure>("total");

	const totals = view.totals.slice(view.totals.length - range);
	const start = totals[0] ?? 0;
	const labels = dayLabels(view.endsOn, range);
	const rankText = m.core_repo_rank_badge({
		n: view.rank.current,
		total: number(view.rank.ranked),
	});

	const stat = (label: string, gain: number) => (
		<div className={`core-repo__stat core-repo__stat--${changeColour(gain)}`}>
			<Stat
				label={label}
				value={signed(gain)}
				size="sm"
				meta={m.core_repo_growth_meta({
					p: percent(growthOf(view.stars, gain), {
						signed: true,
						digits: 1,
						fixed: true,
					}),
				})}
			/>
		</div>
	);

	return (
		<Page className="core-repo">
			<Breadcrumbs
				items={[
					{ label: m.common_nav_rankings(), href: "/rankings" },
					{ label: view.id },
				]}
			/>
			<header className="core-repo__head">
				<div className="core-repo__titles">
					<h1 className="core-repo__title">
						<RepoName id={view.id} />
					</h1>
					<p className="t-lead core-repo__desc">{view.description}</p>
					<div className="cluster core-repo__meta">
						<span className="core-langdot">
							<span className="swatch" aria-hidden="true" />
							{view.language}
						</span>
						<span className="core-repo__rank">
							<Badge className="badge--outline">{rankText}</Badge>
							<RankChange
								rank={view.rank.current}
								previous={view.rank.previous}
								period="week"
							/>
						</span>
						{view.topics.map((topic) => (
							<AppLink
								key={topic}
								className="av-chip av-chip--sm"
								href={`/search?q=${encodeURIComponent(topic)}`}
							>
								#{topic}
							</AppLink>
						))}
					</div>
					<p className="core-fresh">
						<span className="core-fresh__text" suppressHydrationWarning>
							{m.core_fresh_updated({
								time: date(view.updatedAt, "time"),
								snap: date(view.snapshotAt, "time"),
							})}
						</span>
					</p>
				</div>
				<div className="core-repo__actions">
					{session ? (
						<Button
							variant="secondary"
							iconStart="bookmark"
							disabled
							title={m.core_toolbar_reason()}
						>
							{m.core_repo_save_repo()}
						</Button>
					) : (
						<Button
							variant="secondary"
							iconStart="bookmark"
							render={<AppLink href={signInHref(here)} />}
						>
							{m.core_save_sign_in()}
						</Button>
					)}
					<Button
						variant="secondary"
						iconStart="chart"
						render={
							<AppLink href={`/compare?ids=${encodeURIComponent(view.id)}`} />
						}
					>
						{m.core_repo_compare()}
					</Button>
					<a
						className={buttonVariants({ variant: "secondary", square: true })}
						href={`https://github.com/${view.id}`}
						target="_blank"
						rel="noopener noreferrer"
						aria-label={m.core_repo_open_github()}
						title={m.core_repo_open_github()}
					>
						<Icon name="external-link" size={16} />
					</a>
				</div>
			</header>
			<div className="core-repo__body">
				<div className="core-repo__stats">
					<div className="core-repo__stat">
						<Stat
							label={m.core_rank_col_stars()}
							value={view.stars}
							size="sm"
							meta={m.core_repo_live_meta({
								time: date(view.updatedAt, "time"),
							})}
						/>
					</div>
					{stat(m.core_repo_gain_day(), view.gains.day)}
					{stat(m.core_repo_gain_week(), view.gains.week)}
					{stat(m.core_repo_gain_month(), view.gains.month)}
					<div className="core-repo__stat">
						<Stat
							label={m.core_repo_rank()}
							value={`#${view.rank.current}`}
							size="sm"
							meta={m.core_repo_rank_of({ n: number(view.rank.ranked) })}
						/>
					</div>
				</div>
				<div className="core-repo__grid">
					<Card
						as="section"
						aria-labelledby="core-s-history"
						className="core-section core-repo__wide"
					>
						<CardHeader>
							<CardTitle>
								<span id="core-s-history">{m.core_repo_history()}</span>
							</CardTitle>
							<div className="cluster">
								<Segmented
									size="sm"
									aria-label={m.core_repo_range()}
									value={String(range)}
									onValueChange={(value) => setRange(Number(value) as Range)}
									options={[
										{ value: "30", label: m.core_repo_range_30() },
										{ value: "90", label: m.core_repo_range_90() },
									]}
								/>
								<Segmented
									size="sm"
									aria-label={m.core_repo_measure()}
									value={measure}
									onValueChange={(value) => setMeasure(value as Measure)}
									options={[
										{ value: "total", label: m.core_repo_total() },
										{ value: "gained", label: m.core_repo_gained() },
									]}
								/>
							</div>
						</CardHeader>
						<CardBody>
							<div className="core-chart">
								<AreaChart
									series={[
										{
											name:
												measure === "total"
													? m.core_repo_total_stars()
													: m.core_repo_gained_since(),
											values:
												measure === "total"
													? totals
													: totals.map((value) => value - start),
											colour: measure === "total" ? 0 : 2,
										},
									]}
									xLabels={labels}
									height={260}
									zeroBased={measure === "gained"}
									fill
									legend={false}
									title={m.core_repo_history_title({
										name: view.id,
										days: range,
									})}
									formatValue={(value) =>
										measure === "total" ? number(value) : signed(value)
									}
								/>
							</div>
						</CardBody>
					</Card>
					<Card
						as="section"
						aria-labelledby="core-s-daily"
						className="core-section"
					>
						<CardHeader>
							<CardTitle>
								<span id="core-s-daily">{m.core_repo_daily()}</span>
							</CardTitle>
							<span className="t-sm core-muted">
								{messageSlots((markers) => m.core_repo_flow_sum(markers), {
									net: (
										<Gain
											value={view.flow.reduce(
												(a, day) => a + day.added - day.removed,
												0,
											)}
										/>
									),
								})}
							</span>
						</CardHeader>
						<CardBody>
							<div className="core-chart">
								<FlowChart view={view} />
							</div>
						</CardBody>
					</Card>
					<Card
						as="section"
						aria-labelledby="core-s-rank"
						className="core-section"
					>
						<CardHeader>
							<CardTitle>
								<span id="core-s-rank">{m.core_repo_rank_history()}</span>
							</CardTitle>
							<span className="t-sm core-muted">
								{m.core_repo_best_rank({ n: Math.min(...view.rankHistory) })}
							</span>
						</CardHeader>
						<CardBody>
							<div className="core-chart">
								<RankSteps view={view} />
							</div>
						</CardBody>
					</Card>
					<Card
						as="section"
						aria-labelledby="core-s-news"
						className="core-section"
					>
						<CardHeader>
							<CardTitle>
								<span id="core-s-news">{m.core_repo_news()}</span>
							</CardTitle>
						</CardHeader>
						<CardBody>
							{view.news.length ? (
								<ol className="core-newslist is-compact">
									{view.news.map((item) => (
										<li key={item.id}>
											<AppLink
												className="core-newslist__row"
												href={`/feed/${item.id}`}
											>
												<span className="core-newslist__meta">
													<SourceBadge name={item.source.name} plain />
													<LanguageBadge language={item.language} />
													<span
														className="t-sm core-muted"
														suppressHydrationWarning
													>
														{relative(item.publishedAt, { now })}
													</span>
												</span>
												<span
													className="core-newslist__title"
													lang={item.language}
												>
													{item.title}
												</span>
											</AppLink>
										</li>
									))}
								</ol>
							) : (
								<EmptyState
									icon="newspaper"
									title={m.core_repo_no_news()}
									text={m.core_repo_no_news_text()}
									actions={
										<Button size="sm" render={<AppLink href="/feed" />}>
											{m.common_nav_feed()}
										</Button>
									}
								/>
							)}
						</CardBody>
					</Card>
					<Card
						as="section"
						aria-labelledby="core-s-related"
						className="core-section"
					>
						<CardHeader>
							<CardTitle>
								<span id="core-s-related">{m.core_repo_related()}</span>
							</CardTitle>
							<span className="t-sm core-muted">
								{m.core_repo_related_unit()}
							</span>
						</CardHeader>
						<CardBody>
							{view.related.length ? (
								<ol className="core-related">
									{view.related.map((repo) => (
										<li key={repo.id}>
											<AppLink className="core-related__row" href={repo.href}>
												<span className="core-related__main">
													<RepoName id={repo.id} />
													<span className="t-sm core-muted core-related__desc">
														{repo.description}
													</span>
												</span>
												<Sparkline
													values={repo.totals.slice(-30)}
													width={72}
													height={24}
													colour={0}
													fill={false}
													endDot={false}
												/>
												<span
													className={cn(
														"t-num core-related__gain",
														changeClass(repo.weekGain),
													)}
												>
													{signed(repo.weekGain)}
												</span>
											</AppLink>
										</li>
									))}
								</ol>
							) : (
								<EmptyState
									icon="git-branch"
									title={m.core_repo_no_related()}
								/>
							)}
						</CardBody>
					</Card>
				</div>
			</div>
		</Page>
	);
}
