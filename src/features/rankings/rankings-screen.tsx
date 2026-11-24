import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { AppLink } from "#/app/app-link";
import { Page, PageHeader } from "#/app/shell/page-header";
import { useScreenShortcut } from "#/app/shortcuts/use-screen-shortcut";
import { Sparkline } from "#/components/charts";
import { Icon } from "#/components/icon/icon";
import { Button, buttonVariants, IconButton } from "#/components/ui/actions";
import { Th } from "#/components/ui/display/table";
import {
	Checkbox,
	SearchInput,
	Segmented,
	Select,
} from "#/components/ui/inputs";
import { Popover } from "#/components/ui/overlays/popover";
import { Sheet } from "#/components/ui/overlays/sheet";
import { useMediaQuery } from "#/components/ui/overlays/use-media-query";
import { EmptyState } from "#/components/ui/states/empty-state";
import { m } from "#/i18n/paraglide/messages.js";
import { date, number, percent, signed } from "#/lib/format";
import { changeClass } from "../core-screens/change-class";
import { KeyHint } from "../core-screens/key-hint";
import { periodLabel, RankChange } from "../core-screens/rank-change";
import "../core-screens/core.css";
import { RepoName } from "../core-screens/repo-name";
import {
	type Period,
	periods,
	type RankedRepoView,
	type RankingsView,
} from "./model";
import { defaultDir, type RankingsQuery, type Sort } from "./query";
import "./rankings.css";

/** At most four repositories fit on the comparison chart. */
const maxSelected = 4;

const periodPhrase: Record<Period, () => string> = {
	day: m.core_rank_period_phrase_day,
	week: m.core_rank_period_phrase_week,
	month: m.core_rank_period_phrase_month,
};
const sortLabel: Record<Exclude<Sort, never>, () => string> = {
	rank: m.core_rank_sort_rank,
	gained: m.core_rank_sort_gained,
	growth: m.core_rank_sort_growth,
	stars: m.core_rank_sort_stars,
	name: m.core_rank_sort_name,
};
const sortPick: Sort[] = ["rank", "gained", "growth", "stars", "name"];

/** Text with the diacritics and case taken off, so a query finds Vietnamese words typed plain. */
const fold = (text: string) =>
	text.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").toLowerCase();

const growthOf = (repo: RankedRepoView, period: Period) => {
	const start = repo.stars - repo.gains[period];
	return start > 0 ? (repo.gains[period] / start) * 100 : 0;
};

type Row = { repo: RankedRepoView; rank: number; previous: number | null };

/** The repositories the query keeps, in the order it asks for, with their rank in the period. */
function rowsOf(view: RankingsView, query: RankingsQuery): Row[] {
	const { period } = query;
	const ranked = [...view.repos].sort(
		(a, b) => b.gains[period] - a.gains[period] || b.stars - a.stars,
	);
	const words = fold(query.q).split(/\s+/).filter(Boolean);
	const rows = ranked
		.map((repo, index) => ({
			repo,
			rank: index + 1,
			previous: repo.previousRanks[period],
		}))
		.filter(({ repo }) => {
			if (query.lang && repo.language !== query.lang) return false;
			const text = fold(`${repo.id} ${repo.language} ${repo.description}`);
			return words.every((word) => text.includes(word));
		});
	const sign = query.dir === "asc" ? 1 : -1;
	const value = (row: Row): number | string =>
		({
			rank: row.rank,
			name: row.repo.id.toLowerCase(),
			stars: row.repo.stars,
			gained: row.repo.gains[period],
			growth: growthOf(row.repo, period),
		})[query.sort];
	return rows.sort((a, b) => {
		const x = value(a);
		const y = value(b);
		return (x < y ? -1 : x > y ? 1 : 0) * sign || a.rank - b.rank;
	});
}

/** The subtraction behind a net gain: the star counts now and then, and the new stars and unstars. */
function Subtraction({
	repo,
	period,
	snapshotAt,
}: {
	repo: RankedRepoView;
	period: Period;
	snapshotAt: string;
}) {
	const net = repo.gains[period];
	const time = date(snapshotAt, "time");
	const phrase = periodPhrase[period]();
	const term = (value: string, caption: string, tone?: string) => (
		<span className="core-eq__term">
			<span className={`core-eq__num t-num ${tone ?? ""}`}>{value}</span>
			<span className="core-eq__cap">{caption}</span>
		</span>
	);
	const op = (symbol: string, word: string) => (
		<>
			<span className="core-eq__op" aria-hidden="true">
				{symbol}
			</span>
			<span className="sr-only"> {word} </span>
		</>
	);
	return (
		<div className="core-rdetail__inner">
			{/* biome-ignore lint/a11y/useSemanticElements: a fieldset cannot be the grid the equation's terms sit in. */}
			<div
				className="core-rdetail__calc"
				role="group"
				aria-label={m.core_rank_calc_label({ name: repo.id, period: phrase })}
			>
				<p className="core-eq">
					{term(number(repo.stars), m.core_rank_eq_now({ time }))}
					{op("−", m.core_rank_word_minus())}
					{term(
						number(repo.stars - net),
						period === "day"
							? m.core_rank_eq_then_day({ time })
							: m.core_rank_eq_then({
									time,
									date: date(snapshotAt, "day"),
								}),
					)}
					{op("=", m.core_rank_word_equals())}
					{term(
						signed(net),
						m.core_rank_eq_net({ period: phrase }),
						changeClass(net),
					)}
				</p>
				<p className="core-eq-split">
					<span className="t-num core-chg is-up">
						{signed(net + repo.unstars[period])}
					</span>{" "}
					{m.core_rank_new_stars()} {op("−", m.core_rank_word_minus())}{" "}
					<span className="t-num core-chg is-down">
						{number(repo.unstars[period])}
					</span>{" "}
					{m.core_rank_unstars()} {op("=", m.core_rank_word_equals())}{" "}
					<span className={`t-num ${changeClass(net)}`}>{signed(net)}</span>{" "}
					{m.core_rank_net()}
				</p>
			</div>
			<AppLink className="core-rdetail__link" href={repo.href}>
				<span>{m.core_rank_open_repo({ name: repo.id })}</span>
				<Icon name="arrow-right" size={14} />
			</AppLink>
		</div>
	);
}

type Controls = {
	query: RankingsQuery;
	onQuery: (next: RankingsQuery) => void;
	languages: string[];
};

function LanguageSelect({ query, onQuery, languages }: Controls) {
	return (
		<Select
			aria-label={m.core_rank_filter_lang()}
			value={query.lang}
			onValueChange={(lang) => onQuery({ ...query, lang })}
			options={[
				{ value: "", label: m.core_rank_all_langs() },
				...languages.map((value) => ({ value, label: value })),
			]}
		/>
	);
}

function SortSelect({ query, onQuery }: Pick<Controls, "query" | "onQuery">) {
	return (
		<Select
			aria-label={m.core_rank_sort_by()}
			value={query.sort}
			onValueChange={(value) => {
				const sort = value as Sort;
				onQuery({ ...query, sort, dir: defaultDir(sort) });
			}}
			options={sortPick.map((value) => ({
				value,
				label: sortLabel[value](),
			}))}
		/>
	);
}

function QueryInput({ query, onQuery }: Pick<Controls, "query" | "onQuery">) {
	return (
		<SearchInput
			placeholder={m.core_rank_search_ph()}
			aria-label={m.core_rank_search_label()}
			autoComplete="off"
			spellCheck={false}
			value={query.q}
			onChange={(event) => onQuery({ ...query, q: event.target.value })}
			onClear={() => onQuery({ ...query, q: "" })}
		/>
	);
}

/** How the ranking is computed, with the popover that lists the rules. */
function MethodLine() {
	return (
		<p className="core-method-line t-secondary">
			<span>{m.core_rank_method_line()}</span>{" "}
			<Popover
				label={m.core_rank_method_title()}
				trigger={
					<Button variant="link" className="core-method-link">
						{m.core_rank_method_more()}
					</Button>
				}
			>
				<div className="core-method">
					<h2 className="t-h4">{m.core_rank_method_title()}</h2>
					<ul className="core-method__list">
						{[
							m.core_rank_m1,
							m.core_rank_m2,
							m.core_rank_m3,
							m.core_rank_m4,
							m.core_rank_m5,
						].map((point) => (
							<li key={point.name}>{point()}</li>
						))}
					</ul>
				</div>
			</Popover>
		</p>
	);
}

/** The page's intro: where the numbers come from; on a wide screen, how they are computed too. */
function Intro({ view, phone }: { view: RankingsView; phone: boolean }) {
	return (
		<div className="core-rank__intro">
			{phone ? null : <MethodLine />}
			<p className="core-fresh">
				<span className="core-fresh__text" suppressHydrationWarning>
					{m.core_fresh_updated({
						time: date(view.updatedAt, "time"),
						snap: date(view.snapshotAt, "time"),
					})}
				</span>
			</p>
		</div>
	);
}

/** The rankings, as the visitor reads them: a period, filters, and a table or a list of rows. */
export function RankingsScreen({
	view,
	query,
	onQuery,
}: {
	view: RankingsView;
	query: RankingsQuery;
	onQuery: (next: RankingsQuery) => void;
}) {
	const phone = useMediaQuery("(max-width: 639px)");
	const legend = useId();
	const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
	const [picked, setPicked] = useState<readonly string[]>([]);
	const [sheet, setSheet] = useState(false);
	const host = useRef<HTMLDivElement>(null);
	const rows = rowsOf(view, query);
	const languages = [
		...new Set(view.repos.map((repo) => repo.language)),
	].sort();
	const controls: Controls = { query, onQuery, languages };
	const { period } = query;
	const activeFilters = (query.lang ? 1 : 0) + (query.q ? 1 : 0);
	const summary = [
		query.lang || m.core_rank_all_langs(),
		sortLabel[query.sort](),
		...(query.q ? [m.core_rank_search_short({ q: query.q })] : []),
	].join(" · ");

	const toggleOpen = (id: string) =>
		setOpen((current) => {
			const next = new Set(current);
			if (!next.delete(id)) next.add(id);
			return next;
		});
	const togglePicked = (id: string, on: boolean) =>
		setPicked((current) =>
			on
				? current.length < maxSelected
					? [...current, id]
					: current
				: current.filter((x) => x !== id),
		);

	const keyRows = (): HTMLElement[] =>
		Array.from(host.current?.querySelectorAll<HTMLElement>("[data-key]") ?? []);
	const move = (delta: 1 | -1) => {
		const all = keyRows();
		if (all.length === 0) return;
		const active = document.activeElement?.closest("[data-key]");
		const index = active ? all.indexOf(active as HTMLElement) : -1;
		const next = all[Math.min(all.length - 1, Math.max(0, index + delta))];
		next?.focus();
		next?.scrollIntoView({ block: "nearest" });
	};
	useScreenShortcut("j", () => move(1), {
		description: m.core_keys_move,
		target: host,
	});
	useScreenShortcut("k", () => move(-1), { description: m.core_keys_move });
	// Enter on a focused row (not on a control inside it) shows or hides its subtraction.
	useEffect(() => {
		const element = host.current;
		if (!element) return;
		const onKeyDown = (event: KeyboardEvent) => {
			const row = event.target as HTMLElement;
			const key = row.getAttribute("data-key");
			if (event.key === "Enter" && key && row.matches("tr, li")) {
				event.preventDefault();
				setOpen((current) => {
					const next = new Set(current);
					if (!next.delete(key)) next.add(key);
					return next;
				});
			}
		};
		element.addEventListener("keydown", onKeyDown);
		return () => element.removeEventListener("keydown", onKeyDown);
	}, []);

	const select = (repo: RankedRepoView): ReactNode => (
		<Checkbox
			aria-label={m.core_rank_select_row({ name: repo.id })}
			checked={picked.includes(repo.id)}
			disabled={!picked.includes(repo.id) && picked.length >= maxSelected}
			onCheckedChange={(on) => togglePicked(repo.id, on === true)}
		/>
	);
	const save = (repo: RankedRepoView) => (
		<IconButton
			icon="bookmark"
			label={`${m.core_rank_save_col()}: ${repo.id}`}
			variant="ghost"
			size="sm"
			disabled
			title={m.core_toolbar_reason()}
		/>
	);
	const split = (repo: RankedRepoView) => {
		const expanded = open.has(repo.id);
		const added = repo.gains[period] + repo.unstars[period];
		const text = m.core_rank_split({
			added: signed(added),
			removed: signed(-repo.unstars[period]),
		});
		return (
			<button
				type="button"
				className="core-split"
				aria-expanded={expanded}
				aria-controls={`core-rd-${repo.id.replace("/", "--")}`}
				aria-label={`${text}. ${(expanded ? m.core_rank_split_less : m.core_rank_split_more)({ name: repo.id })}`}
				onClick={() => toggleOpen(repo.id)}
			>
				<span className="core-split__text">{text}</span>
				<Icon name="chevron-down" size={12} />
			</button>
		);
	};
	const detail = (repo: RankedRepoView) => (
		<Subtraction repo={repo} period={period} snapshotAt={view.snapshotAt} />
	);
	const detailId = (repo: RankedRepoView) =>
		`core-rd-${repo.id.replace("/", "--")}`;
	const sortProps = (key: Sort) => ({
		sort: (query.sort === key
			? query.dir === "asc"
				? "ascending"
				: "descending"
			: "none") as "ascending" | "descending" | "none",
		onSort: () =>
			onQuery(
				query.sort === key
					? { ...query, dir: query.dir === "asc" ? "desc" : "asc" }
					: { ...query, sort: key, dir: defaultDir(key) },
			),
	});

	const legendBlock = (
		<div className="core-rank-legend">
			{phone ? <MethodLine /> : null}
			<details className="core-rank-legend__details" open={!phone}>
				<summary>
					<Icon name="help-circle" size={14} />
					<span>{m.core_rank_legend_title()}</span>
				</summary>
				<p className="t-caption" id={legend}>
					{m.core_rank_legend({ n: number(view.repos.length) })}
				</p>
			</details>
			<KeyHint
				hints={[
					{ keys: ["J", "K"], label: m.core_keys_move() },
					{ keys: ["enter"], label: m.core_keys_split() },
				]}
			/>
		</div>
	);

	return (
		<Page width="wide" className={`core-rank${phone ? " is-phone" : ""}`}>
			<PageHeader title={m.core_rank_title()} />
			<Intro view={view} phone={phone} />
			<div className="core-toolbar core-rank__toolbar">
				<Segmented
					aria-label={m.core_rank_period()}
					value={period}
					onValueChange={(value) =>
						onQuery({ ...query, period: value as Period })
					}
					options={periods.map((value) => ({
						value,
						label: periodLabel[value](),
					}))}
				/>
				<Sheet
					open={sheet}
					onOpenChange={setSheet}
					title={m.core_rank_filters()}
					side={false}
					trigger={
						<Button
							variant="secondary"
							className="core-rank__filterbtn"
							aria-haspopup="dialog"
						>
							<Icon name="sliders" size={16} />
							<span className="core-rank__filtertext">
								<span className="core-rank__filterlabel">
									{m.core_rank_filters()}
								</span>
								<span className="core-rank__filtersep"> · </span>
								<span className="core-rank__filtersum">{summary}</span>
							</span>
							<span className="count" hidden={!activeFilters}>
								{number(activeFilters)}
							</span>
						</Button>
					}
					actions={
						<Button
							variant="ghost"
							onClick={() => onQuery({ ...query, lang: "", q: "" })}
						>
							{m.core_rank_clear_filters()}
						</Button>
					}
				>
					<div className="core-rank-sheet">
						<LanguageSelect {...controls} />
						<SortSelect query={query} onQuery={onQuery} />
						<QueryInput query={query} onQuery={onQuery} />
					</div>
				</Sheet>
				<div className="core-toolbar__field core-toolbar__lang">
					<LanguageSelect {...controls} />
				</div>
				<div className="core-toolbar__field core-toolbar__sort">
					<SortSelect query={query} onQuery={onQuery} />
				</div>
				<div className="core-toolbar__field core-toolbar__search">
					<QueryInput query={query} onQuery={onQuery} />
				</div>
				<div className="core-toolbar__end">
					{picked.length >= 2 ? (
						<AppLink
							className={buttonVariants({ variant: "primary" })}
							href={`/compare?ids=${picked.join(",")}`}
						>
							{m.core_rank_compare_go({ n: picked.length })}
						</AppLink>
					) : null}
					<span className="t-sm core-muted core-count" aria-live="polite">
						{rows.length === view.repos.length
							? m.core_rank_count_all({ n: number(rows.length) })
							: m.core_rank_count_some({
									n: number(rows.length),
									total: number(view.repos.length),
								})}
					</span>
				</div>
			</div>
			{phone ? null : legendBlock}
			<div className="core-rank-host" ref={host}>
				{rows.length === 0 ? (
					<div className="card">
						<EmptyState
							icon="filter"
							title={m.core_rank_none_title()}
							text={m.core_rank_none_text()}
							actions={
								<Button
									variant="primary"
									iconStart="x"
									onClick={() => onQuery({ ...query, lang: "", q: "" })}
								>
									{m.core_rank_clear_filters()}
								</Button>
							}
						/>
					</div>
				) : phone ? (
					<ol className="core-rank-list" aria-label={m.core_rank_caption()}>
						{rows.map((row) => (
							<li
								key={row.repo.id}
								data-key={row.repo.id}
								tabIndex={-1}
								className={`core-rrow${open.has(row.repo.id) ? " is-open" : ""}`}
							>
								<span className="core-rrow__rank">
									<span className="t-num core-rankcell__n">
										{number(row.rank)}
									</span>
									<RankChange
										rank={row.rank}
										previous={row.previous}
										period={period}
									/>
								</span>
								<span className="core-rrow__main">
									<AppLink className="core-rank__link" href={row.repo.href}>
										<RepoName id={row.repo.id} />
									</AppLink>
								</span>
								<span className="core-rrow__nums">
									<span
										className={`t-num core-rrow__gain ${changeClass(row.repo.gains[period])}`}
									>
										<span className="sr-only">{m.core_rank_col_gain()} </span>
										{signed(row.repo.gains[period])}
									</span>
								</span>
								<span className="core-rrow__save">{save(row.repo)}</span>
								<span className="core-rrow__sub">
									<span className="core-rrow__meta">
										<span className="core-rrow__lang">{row.repo.language}</span>
										{" · "}
										<span
											className={`t-num ${changeClass(growthOf(row.repo, period))}`}
										>
											<span className="sr-only">
												{m.core_rank_col_growth()}{" "}
											</span>
											{percent(growthOf(row.repo, period), {
												signed: true,
												digits: 1,
												fixed: true,
											})}
										</span>
									</span>
									{split(row.repo)}
								</span>
								<div
									className="core-rrow__detail"
									id={detailId(row.repo)}
									hidden={!open.has(row.repo.id)}
								>
									{open.has(row.repo.id) ? detail(row.repo) : null}
								</div>
							</li>
						))}
					</ol>
				) : (
					<div className="core-rank-rows">
						<div className="table-wrap core-rank-wrap">
							<table className="table core-rank-table">
								<caption className="sr-only">{m.core_rank_caption()}</caption>
								<thead>
									<tr>
										<th scope="col" className="col-shrink core-col-select">
											<span className="sr-only">
												{m.core_rank_select_col()}
											</span>
										</th>
										<Th shrink {...sortProps("rank")}>
											{m.core_rank_col_rank()}
										</Th>
										<Th {...sortProps("name")}>{m.core_rank_col_repo()}</Th>
										<Th numeric {...sortProps("stars")}>
											{m.core_rank_col_stars()}
										</Th>
										<Th numeric {...sortProps("gained")}>
											{m.core_rank_col_gain()}
										</Th>
										<Th numeric {...sortProps("growth")}>
											{m.core_rank_col_growth()}
											<Icon name="help-circle" size={13} />
										</Th>
										<th scope="col" className="core-col-trend">
											{m.core_rank_col_trend()}
										</th>
										<th scope="col" className="col-shrink core-col-save">
											<span className="sr-only">{m.core_rank_save_col()}</span>
										</th>
									</tr>
								</thead>
								<tbody>
									{rows.flatMap((row) => {
										const { repo } = row;
										const growth = growthOf(repo, period);
										return [
											<tr
												key={repo.id}
												data-key={repo.id}
												tabIndex={-1}
												className={`${picked.includes(repo.id) ? "is-selected" : ""}${open.has(repo.id) ? " is-open" : ""}`}
											>
												<td className="col-shrink core-col-select">
													{select(repo)}
												</td>
												<td className="col-shrink core-col-rank">
													<span className="core-rankcell">
														<span className="t-num core-rankcell__n">
															{number(row.rank)}
														</span>
														<RankChange
															rank={row.rank}
															previous={row.previous}
															period={period}
														/>
													</span>
												</td>
												<td className="core-col-repo">
													<AppLink className="core-rank__link" href={repo.href}>
														<RepoName id={repo.id} />
													</AppLink>
													<span className="core-rank__sub">
														<span className="core-langdot">
															<span className="swatch" aria-hidden="true" />
															{repo.language}
														</span>
														<span className="core-rank__desc">
															{repo.description}
														</span>
													</span>
												</td>
												<td className="num">{number(repo.stars)}</td>
												<td className="num core-col-gain">
													<span className="core-gainstack">
														<span
															className={`t-num core-gainstack__net ${changeClass(repo.gains[period])}`}
														>
															{signed(repo.gains[period])}
														</span>
														{split(repo)}
													</span>
												</td>
												<td className="num">
													<span className={changeClass(growth)}>
														{percent(growth, {
															signed: true,
															digits: 1,
															fixed: true,
														})}
													</span>
												</td>
												<td className="core-col-trend">
													<Sparkline
														values={repo.trend}
														width={96}
														height={28}
														colour={0}
														fill={false}
														endDot={false}
														label={m.core_rank_trend_label({ name: repo.id })}
													/>
												</td>
												<td className="col-shrink core-col-save">
													{save(repo)}
												</td>
											</tr>,
											<tr
												key={`${repo.id}-detail`}
												className="core-rdetail"
												id={detailId(repo)}
												hidden={!open.has(repo.id)}
											>
												<td colSpan={8}>
													{open.has(repo.id) ? detail(repo) : null}
												</td>
											</tr>,
										];
									})}
								</tbody>
							</table>
						</div>
					</div>
				)}
			</div>
			{phone ? legendBlock : null}
		</Page>
	);
}
