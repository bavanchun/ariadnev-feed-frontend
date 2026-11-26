import { Sparkline } from "#/components/charts/sparkline";
import { Icon } from "#/components/icon/icon";
import { Badge } from "#/components/ui/display/badge";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { number, percent, signed } from "#/lib/format";
import type { Period, RepoRef, StoryRow } from "../model";

/** Where a repository's page is. */
export const repoHref = (repo: RepoRef) => `/repos/${repo.owner}/${repo.name}`;

/** Gains and drops are the only things the tiles colour: up, down, flat. */
export function changeClass(delta: number): string {
	return `core-chg is-${delta > 0 ? "up" : delta < 0 ? "down" : "flat"}`;
}

/** A repository name: the owner dimmed, the name in full colour. */
export function RepoName({
	repo,
	className,
}: {
	repo: RepoRef;
	className?: string;
}) {
	return (
		<span className={cn("core-rname", className)}>
			<span className="core-rname__owner">{repo.owner}/</span>
			<span className="core-rname__repo">{repo.name}</span>
		</span>
	);
}

/** A signed figure in the change colour. */
export function Gain({
	value,
	className,
}: {
	value: number;
	className?: string;
}) {
	return (
		<span className={cn("t-num", changeClass(value), className)}>
			{signed(value)}
		</span>
	);
}

export const pct = (value: number) =>
	percent(value, { signed: true, digits: 1, fixed: true });
export const share = (value: number) =>
	percent(value, { digits: 1, fixed: true });

/** Counts of ten thousand and over are written in thousands. */
export function bigCount(value: number): string {
	if (Math.abs(value) < 10_000) return number(value);
	return m.home_unit_thousand({
		n: number(Math.round(value / 100) / 10, { maximumFractionDigits: 1 }),
	});
}

/** A neutral 30-day line beside a figure. */
export function Spark({
	values,
	width,
	height,
}: {
	values: readonly number[];
	width: number;
	height: number;
}) {
	return (
		<Sparkline
			values={values}
			width={width}
			height={height}
			colour={0}
			fill={false}
		/>
	);
}

const periodName: Record<Period, () => string> = {
	day: m.home_period_day,
	week: m.home_period_week,
	month: m.home_period_month,
};
export const periodLabel = (period: Period) => periodName[period]();

/** How a repository's rank moved since the period before, as an arrow and a count. */
export function RankChange({
	rank,
	previous,
	period,
}: {
	rank: number;
	previous: number | null;
	period: Period;
}) {
	if (previous === null) {
		return <span className="core-rchg is-new">{m.home_rank_new()}</span>;
	}
	const moved = previous - rank;
	const text =
		moved > 0
			? m.home_rank_up_by({
					n: moved,
					period: periodLabel(period).toLowerCase(),
				})
			: moved < 0
				? m.home_rank_down_by({
						n: -moved,
						period: periodLabel(period).toLowerCase(),
					})
				: m.home_rank_same();
	return (
		<span className={cn("core-rchg", changeClass(moved))} title={text}>
			<span aria-hidden="true" className="core-rchg__vis">
				<Icon
					name={moved > 0 ? "arrow-up" : moved < 0 ? "arrow-down" : "minus"}
					size={12}
				/>
				{moved ? number(Math.abs(moved)) : null}
			</span>
			<span className="sr-only">{text}</span>
		</span>
	);
}

/** The story's original language, as a small badge. */
export function LangBadge({ lang }: { lang: StoryRow["lang"] }) {
	return (
		<Badge tone="outline" className="core-lang">
			<span aria-hidden="true">{lang === "vi" ? "VI" : "EN"}</span>
			<span className="sr-only">
				{m.home_lang_original({
					lang: lang === "vi" ? m.home_lang_vi() : m.home_lang_en(),
				})}
			</span>
		</Badge>
	);
}

export function VersionBadge({ version }: { version: string }) {
	return (
		<Badge tone="outline" className="core-version">
			{version}
		</Badge>
	);
}
