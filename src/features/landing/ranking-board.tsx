import { type CSSProperties, type ReactNode, useId, useState } from "react";
import { AppLink } from "#/app/app-link";
import { Icon } from "#/components/icon/icon";
import { LiveIndicator } from "#/components/ui/display/live-indicator";
import { Segmented } from "#/components/ui/inputs/segmented";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { number, percent, signed } from "#/lib/format";
import type { RankingBoardView, RankPeriod, RankRow } from "./model";
import "./landing.css";

const periods: RankPeriod[] = ["day", "week", "month"];

const periodLabel: Record<RankPeriod, () => string> = {
	day: m.landing_period_day,
	week: m.landing_period_week,
	month: m.landing_period_month,
};
const boardTitle: Record<RankPeriod, () => string> = {
	day: m.landing_board_title_day,
	week: m.landing_board_title_week,
	month: m.landing_board_title_month,
};

type Change = "up" | "down" | "flat";
const changeOf = (value: number): Change =>
	value > 0 ? "up" : value < 0 ? "down" : "flat";

/** A bar's length is its share of the leader, never under 9 % of the row. */
function widthFor(value: number, max: number): number {
	return Math.max(9, Math.round((value / max) * 100));
}

const lengthOf = (width: number) => ({ "--wn": width }) as CSSProperties;

/**
 * One copy of a row's text: the board draws it twice, in bar ink and in page ink. The compact
 * board has no description line, so its name sits centred in the row.
 */
function RowCells({
	row,
	rank,
	compact,
}: {
	row: RankRow;
	rank: number;
	compact: boolean;
}) {
	return (
		<span className="wl-row__cells">
			<span className="wl-row__rank">{number(rank)}</span>
			<span className="wl-row__repo">
				<span className="wl-row__name t-repo">
					<span className="wl-row__owner">{row.owner}/</span>
					{row.name}
				</span>
				{compact ? null : (
					<span className="wl-row__desc">{row.description}</span>
				)}
			</span>
			<span className="wl-row__lang">{row.language}</span>
			<span className="wl-row__gain t-num">{signed(row.gain)}</span>
			<span className="wl-row__pct t-num">
				{percent(row.growth, { signed: true, digits: 1, fixed: true })}
			</span>
		</span>
	);
}

function Columns() {
	return (
		<div className="wl-cols" aria-hidden="true">
			<span>{m.landing_rank_col_rank()}</span>
			<span>{m.landing_rank_col_repo()}</span>
			<span className="wl-cols__lang">{m.landing_rank_col_lang()}</span>
			<span className="wl-cols__num">{m.landing_rank_col_gain()}</span>
			<span className="wl-cols__num wl-cols__pct">
				{m.landing_rank_col_growth()}
			</span>
		</div>
	);
}

function BoardFoot({ note }: { note?: ReactNode }) {
	return (
		<div className="wl-board__foot">
			<div className="wl-board__key">
				<p className="wl-board__legend">
					<span className="wl-board__swatch" aria-hidden="true" />
					<span>{m.landing_board_legend()}</span>
				</p>
				{note}
			</div>
			<AppLink href="/rankings" className="wl-board__all">
				{m.landing_board_all()}
				<Icon name="arrow-right" size={16} />
			</AppLink>
		</div>
	);
}

/**
 * The landing page's ranking board, with real rows: each row is a bar whose length is the net
 * gain (the leader owns the whole row) and whose hue is the direction of change. Switching
 * the period moves the bars.
 */
export function RankingBoard({
	view,
	compact = false,
}: {
	view: RankingBoardView;
	compact?: boolean;
}) {
	const id = useId();
	const [period, setPeriod] = useState<RankPeriod>("day");
	const rows = view.rows[period].slice(0, compact ? 3 : undefined);
	const max = Math.max(1, rows[0]?.gain ?? 1);
	return (
		<div className={cn("wl-board", compact && "wl-board--compact")}>
			<div className="wl-board__head">
				<div className="wl-board__heading">
					<h2 className="wl-board__title" id={`${id}-title`}>
						{boardTitle[period]()}
					</h2>
					<p className="wl-board__meta">
						<LiveIndicator
							stream={{ subscribe: () => () => {} }}
							label={m.landing_board_live({ time: view.updatedAt })}
						/>
						<span>
							{(view.sample ? m.landing_board_meta : m.landing_board_meta_all)({
								n: number(view.sampleSize),
							})}
						</span>
					</p>
				</div>
				{compact ? null : (
					<Segmented
						aria-label={m.landing_board_period()}
						size="sm"
						value={period}
						onValueChange={(next) => setPeriod(next as RankPeriod)}
						options={periods.map((value) => ({
							value,
							label: periodLabel[value](),
						}))}
					/>
				)}
			</div>
			{compact ? null : <Columns />}
			<ol
				className="wl-rows"
				aria-labelledby={`${id}-title`}
				aria-describedby={`${id}-note`}
			>
				{rows.map((row, index) => (
					<li
						key={row.id}
						className={cn("wl-row", `is-${changeOf(row.gain)}`)}
						style={lengthOf(widthFor(row.gain, max))}
					>
						<AppLink
							href={`/repos/${row.owner}/${row.name}`}
							className="wl-row__link"
						>
							<span className="wl-row__bar" aria-hidden="true">
								<RowCells row={row} rank={index + 1} compact={compact} />
							</span>
							<span className="wl-row__rest">
								<RowCells row={row} rank={index + 1} compact={compact} />
							</span>
						</AppLink>
					</li>
				))}
			</ol>
			<BoardFoot
				note={
					<p id={`${id}-note`} className="wl-board__note">
						{m.landing_board_note()}
					</p>
				}
			/>
		</div>
	);
}

/** Bar lengths of the illustration: a falling set, like a real board's shares of its leader. */
const illustrationWidths = [100, 78, 57, 41, 30] as const;

/** Placeholder bars for one row; like the populated compact board, the compact one has no description line. */
function PlaceholderCells({
	rank,
	compact,
}: {
	rank: number;
	compact: boolean;
}) {
	return (
		<span className="wl-row__cells">
			<span className="wl-row__rank">{number(rank)}</span>
			<span className="wl-row__repo">
				<span className="wl-ph wl-ph--name" />
				{compact ? null : <span className="wl-ph wl-ph--desc" />}
			</span>
			<span className="wl-ph wl-ph--lang" />
			<span className="wl-ph wl-ph--num" />
			<span className="wl-ph wl-ph--pct" />
		</span>
	);
}

/**
 * The board's frame with bars and neutral placeholder bars where the repositories and figures
 * would be, labelled as an illustration. It stands in until the rankings exist: it shows the
 * board's layout and rhythm, and no invented repository or number.
 */
export function RankingBoardIllustration({
	compact = false,
}: {
	compact?: boolean;
}) {
	const id = useId();
	const rows = illustrationWidths.slice(0, compact ? 3 : 5);
	return (
		<div className={cn("wl-board", compact && "wl-board--compact")}>
			<div className="wl-board__head">
				<div className="wl-board__heading">
					<h2 className="wl-board__title" id={`${id}-title`}>
						{m.landing_board_title_day()}
					</h2>
					<p className="wl-board__meta">
						<span>{m.landing_ill_label()}</span>
					</p>
				</div>
			</div>
			{compact ? null : <Columns />}
			<ol className="wl-rows" aria-labelledby={`${id}-title`}>
				{rows.map((width, index) => (
					<li
						key={width}
						className="wl-row is-flat wl-row--ill"
						style={lengthOf(width)}
					>
						<span className="wl-row__link">
							<span className="wl-row__bar" aria-hidden="true">
								<PlaceholderCells rank={index + 1} compact={compact} />
							</span>
							<span className="wl-row__rest" aria-hidden="true">
								<PlaceholderCells rank={index + 1} compact={compact} />
							</span>
						</span>
					</li>
				))}
			</ol>
			<BoardFoot
				note={<p className="wl-board__note">{m.landing_ill_note()}</p>}
			/>
		</div>
	);
}
