import { useMemo, useRef, useState } from "react";
import { useNow } from "#/app/clock";
import { Sparkline } from "#/components/charts";
import { Icon } from "#/components/icon/icon";
import { Button, IconButton } from "#/components/ui/actions";
import { Card } from "#/components/ui/display/card";
import { changeColour } from "#/components/ui/display/colour-policy";
import { Delta } from "#/components/ui/display/delta";
import { Table } from "#/components/ui/display/table";
import { useToast } from "#/components/ui/feedback/toast";
import { Checkbox } from "#/components/ui/inputs/checkbox";
import { SearchInput } from "#/components/ui/inputs/search-input";
import { Segmented } from "#/components/ui/inputs/segmented";
import { Menu, type MenuEntry } from "#/components/ui/overlays/menu";
import { useMediaQuery } from "#/components/ui/overlays/use-media-query";
import { EmptyState } from "#/components/ui/states/empty-state";
import { ButtonLink } from "#/features/landing/button-link";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { date, number, relative } from "#/lib/format";
import { AccountPage } from "./account-page";
import { CollectionDialog, type CollectionDraft } from "./collection-dialog";
import { CollectionPicker } from "./collection-picker";
import type { SavedItem, SavedView } from "./model";
import { plural } from "./plural";
import { LangBadge, RepoLink, Stars } from "./repo-parts";
import { SizedSelect } from "./sized-select";

type SortKey = "recent" | "stars" | "growth" | "name";
type ViewKind = "list" | "grid";

const sortLabel: Record<SortKey, () => string> = {
	recent: m.account_saved_sort_recent,
	stars: m.account_saved_sort_stars,
	growth: m.account_saved_sort_growth,
	name: m.account_saved_sort_name,
};

/** The write handlers of the saved list; an absent handler leaves its control disabled. */
export type SavedHandlers = {
	onRemove?: (ids: string[]) => void;
	/** Puts the repositories into a collection that exists. */
	onAddToCollection?: (collectionId: string, ids: string[]) => void;
	/** Creates a collection holding the repositories. */
	onCreateCollection?: (draft: CollectionDraft, ids: string[]) => void;
	/** Puts back what the last removal took out. */
	onUndoRemove?: (ids: string[]) => void;
};

const folded = (text: string) =>
	text
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.replace(/đ/g, "d")
		.replace(/Đ/g, "D")
		.toLowerCase();

const sorters: Record<SortKey, (a: SavedItem, b: SavedItem) => number> = {
	recent: (a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt),
	stars: (a, b) => b.stars - a.stars,
	growth: (a, b) => b.weekGain - a.weekGain,
	name: (a, b) => a.id.localeCompare(b.id),
};

function Trend({
	repo,
	width,
	height,
}: {
	repo: SavedItem;
	width: number;
	height: number;
}) {
	const change = changeColour(repo.weekGain);
	return (
		<Sparkline
			values={repo.history.slice(-30)}
			width={width}
			height={height}
			colour={change === "up" ? 2 : change === "down" ? 4 : 0}
			label={m.account_saved_trend_label({ repo: repo.id })}
		/>
	);
}

function Teach() {
	return (
		<div className="acc-teach">
			<div className="acc-teach__demo" aria-hidden="true">
				<div className="acc-teach__repo">
					<span className="t-repo">ollama/ollama</span>
					<Delta value={903} />
				</div>
				<span className="btn btn--secondary btn--sm acc-teach__btn">
					<Icon name="bookmark" size={14} />
					<span>{m.account_saved_teach_button()}</span>
				</span>
			</div>
			<EmptyState
				headingLevel="h2"
				title={m.account_saved_empty_title()}
				text={m.account_saved_empty_text()}
				actions={
					<>
						<ButtonLink
							href="/rankings"
							variant="primary"
							iconStart="trending-up"
						>
							{m.account_saved_empty_rankings()}
						</ButtonLink>
						<ButtonLink href="/import-stars" iconStart="github">
							{m.account_saved_import()}
						</ButtonLink>
					</>
				}
			/>
		</div>
	);
}

/**
 * The saved list: a toolbar to filter, sort and switch between a table and a grid, the rows with
 * a checkbox and a menu each, and a bar that appears once something is selected. Writing is the
 * caller's; without a handler the control stays, disabled. On a phone the rows are a compact list.
 */
export function SavedPage({
	view,
	...handlers
}: { view: SavedView } & SavedHandlers) {
	const now = useNow();
	const toast = useToast();
	const phone = useMediaQuery("(max-width: 639px)");
	const [query, setQuery] = useState("");
	const [language, setLanguage] = useState("all");
	const [sort, setSort] = useState<SortKey>("recent");
	const [kind, setKind] = useState<ViewKind>("list");
	const [selected, setSelected] = useState<string[]>([]);
	const [removed, setRemoved] = useState<string[]>([]);
	const [creating, setCreating] = useState<string[] | null>(null);
	const [picking, setPicking] = useState<string[]>([]);
	const root = useRef<HTMLDivElement>(null);
	// Focus goes to the select-all box, or the search field when that is gone, once a row leaves.
	const refocus = () =>
		queueMicrotask(() =>
			root.current
				?.querySelector<HTMLElement>(
					'.acc-resultbar [role="checkbox"], .acc-toolbar input[type="search"]',
				)
				?.focus(),
		);

	const items = useMemo(
		() => view.items.filter((item) => !removed.includes(item.id)),
		[view.items, removed],
	);
	const counts = useMemo(() => {
		const out = new Map<string, number>();
		for (const item of items) {
			out.set(item.language, (out.get(item.language) ?? 0) + 1);
		}
		return [...out.entries()].sort(([a], [b]) => a.localeCompare(b));
	}, [items]);
	const activeLanguage = counts.some(([name]) => name === language)
		? language
		: "all";
	const visible = useMemo(() => {
		const needle = folded(query.trim());
		return items
			.filter(
				(item) =>
					(activeLanguage === "all" || item.language === activeLanguage) &&
					(!needle ||
						folded(`${item.id} ${item.description} ${item.language}`).includes(
							needle,
						)),
			)
			.sort(sorters[sort]);
	}, [items, query, activeLanguage, sort]);
	const chosen = selected.filter((id) =>
		visible.some((item) => item.id === id),
	);
	const everyVisible = visible.length > 0 && chosen.length === visible.length;

	const toggle = (id: string, on: boolean) =>
		setSelected((current) =>
			on
				? [...current.filter((x) => x !== id), id]
				: current.filter((x) => x !== id),
		);
	const remove = (ids: string[]) => {
		if (!ids.length || !handlers.onRemove) return;
		handlers.onRemove(ids);
		setRemoved((current) => [...current, ...ids]);
		setSelected((current) => current.filter((id) => !ids.includes(id)));
		refocus();
		toast(
			plural(
				ids.length,
				m.account_saved_removed_one,
				m.account_saved_removed_other,
			),
			{
				action: {
					label: m.ui_overlays_undo(),
					run: () => {
						handlers.onUndoRemove?.(ids);
						setRemoved((current) => current.filter((id) => !ids.includes(id)));
						toast(m.account_saved_restored(), { tone: "pos" });
					},
				},
			},
		);
	};
	const rowMenu = (item: SavedItem): MenuEntry[] => [
		{
			label: m.account_saved_open_repo(),
			icon: "arrow-up-right",
			href: `/repos/${item.id}`,
		},
		{
			label: m.account_saved_add_to_one(),
			icon: "folder",
			disabled: !handlers.onAddToCollection && !handlers.onCreateCollection,
			onSelect: () => setPicking([item.id]),
		},
		{ kind: "separator" },
		{
			label: m.account_saved_remove_one(),
			icon: "trash",
			tone: "danger",
			disabled: !handlers.onRemove,
			onSelect: () => remove([item.id]),
		},
	];
	const rowActions = (item: SavedItem) => {
		const label = m.account_saved_row_menu({ repo: item.id });
		return (
			<Menu
				label={label}
				items={rowMenu(item)}
				align="end"
				trigger={
					<IconButton
						icon="more"
						size="sm"
						className="acc-touch"
						label={label}
					/>
				}
			/>
		);
	};
	const pick = (item: SavedItem) => (
		<span className="acc-hit">
			<Checkbox
				aria-label={m.account_saved_select_one({ repo: item.id })}
				checked={selected.includes(item.id)}
				onCheckedChange={(on) => toggle(item.id, on)}
			/>
		</span>
	);
	const savedAgo = (item: SavedItem) =>
		m.account_saved_saved_ago({ when: relative(item.savedAt, { now }) });

	const empty = items.length === 0;
	return (
		<AccountPage
			nav={false}
			title={m.common_route_saved()}
			lead={
				empty
					? m.account_saved_lead_empty()
					: plural(
							items.length,
							m.account_saved_lead_one,
							m.account_saved_lead_other,
						)
			}
			actions={
				<ButtonLink href="/import-stars" iconStart="github">
					{m.account_saved_import()}
				</ButtonLink>
			}
		>
			<div className="acc-saved" ref={root}>
				{empty ? (
					<Teach />
				) : (
					<div className="acc-stack acc-saved__wrap">
						<search
							className="acc-toolbar"
							aria-label={m.account_saved_toolbar()}
						>
							<span className="acc-toolbar__search">
								<SearchInput
									placeholder={m.account_saved_search_ph()}
									aria-label={m.account_saved_search_label()}
									autoComplete="off"
									spellCheck={false}
									value={query}
									onChange={(event) => setQuery(event.currentTarget.value)}
								/>
							</span>
							<div className="acc-toolbar__item">
								<SizedSelect
									aria-label={m.account_saved_lang_label()}
									value={activeLanguage}
									onValueChange={setLanguage}
									options={[
										{ value: "all", label: m.account_saved_lang_all() },
										...counts.map(([name, count]) => ({
											value: name,
											label: m.account_saved_lang_count({
												lang: name,
												n: number(count),
											}),
										})),
									]}
								/>
							</div>
							<div className="acc-toolbar__item acc-toolbar__sort">
								<span className="acc-toolbar__label" aria-hidden="true">
									{m.account_saved_sort_short()}
								</span>
								<SizedSelect
									aria-label={m.account_saved_sort_label()}
									value={sort}
									onValueChange={(value) => setSort(value as SortKey)}
									options={(Object.keys(sortLabel) as SortKey[]).map((key) => ({
										value: key,
										label: sortLabel[key](),
									}))}
								/>
							</div>
							<Segmented
								className="acc-view-toggle"
								aria-label={m.account_saved_view_label()}
								value={kind}
								onValueChange={(value) => setKind(value as ViewKind)}
								options={[
									{
										value: "list",
										icon: "list",
										ariaLabel: m.account_saved_view_list(),
									},
									{
										value: "grid",
										icon: "grid",
										ariaLabel: m.account_saved_view_grid(),
									},
								]}
							/>
						</search>
						<div className="acc-resultbar">
							<Checkbox
								label={m.account_saved_select_all()}
								className="acc-check"
								checked={everyVisible}
								indeterminate={chosen.length > 0 && !everyVisible}
								onCheckedChange={(on) =>
									setSelected(on ? visible.map((item) => item.id) : [])
								}
							/>
							<span className="t-sm t-secondary">
								{visible.length === items.length
									? plural(
											items.length,
											m.account_saved_count_all_one,
											m.account_saved_count_all_other,
										)
									: m.account_saved_count_some({
											shown: number(visible.length),
											total: number(items.length),
										})}
							</span>
						</div>
						<div className="acc-saved__results">
							{visible.length === 0 ? (
								<Card>
									<EmptyState
										icon="search"
										headingLevel="h2"
										title={m.account_saved_no_match()}
										text={m.account_saved_no_match_text()}
										actions={
											<Button
												onClick={() => {
													setQuery("");
													setLanguage("all");
													root.current
														?.querySelector<HTMLElement>(
															'.acc-toolbar input[type="search"]',
														)
														?.focus();
												}}
											>
												{m.account_saved_clear_filters()}
											</Button>
										}
									/>
								</Card>
							) : phone ? (
								<Card
									as="ul"
									className="list list--divided acc-compact"
									role="list"
								>
									{visible.map((item) => (
										<li key={item.id} data-id={item.id}>
											<div
												className={cn(
													"list-row acc-compact__row",
													selected.includes(item.id) && "is-selected",
												)}
											>
												{pick(item)}
												<div className="list-row__main">
													<RepoLink id={item.id} className="t-truncate" />
													<span className="acc-compact__meta">
														<span className="acc-langdot" aria-hidden="true" />
														{item.language}
														<Stars count={item.stars} />
														<Delta value={item.weekGain} />
													</span>
												</div>
												{rowActions(item)}
											</div>
										</li>
									))}
								</Card>
							) : kind === "grid" ? (
								<ul className="acc-repo-grid">
									{visible.map((item) => (
										<Card
											as="li"
											key={item.id}
											data-id={item.id}
											className={cn(
												"acc-repo-card",
												selected.includes(item.id) && "card--selected",
											)}
										>
											<div className="acc-repo-card__top">
												{pick(item)}
												<h2 className="acc-repo-card__name">
													<RepoLink id={item.id} className="t-truncate" />
												</h2>
												{rowActions(item)}
											</div>
											<p className="acc-desc acc-clamp t-sm t-secondary">
												{item.description}
											</p>
											<div className="acc-repo-card__stats">
												<LangBadge language={item.language} />
												<Stars count={item.stars} />
												<Delta value={item.weekGain} />
											</div>
											<div className="acc-repo-card__foot">
												<Trend repo={item} width={120} height={30} />
												<span className="t-caption" suppressHydrationWarning>
													{savedAgo(item)}
												</span>
											</div>
										</Card>
									))}
								</ul>
							) : (
								<Table
									caption={m.common_route_saved()}
									className="acc-table-wrap"
								>
									<thead>
										<tr>
											<th className="col-shrink" scope="col">
												<span className="sr-only">
													{m.account_saved_col_select()}
												</span>
											</th>
											<th scope="col">{m.account_saved_col_repo()}</th>
											<th scope="col">{m.account_saved_col_lang()}</th>
											<th scope="col" className="num">
												{m.account_saved_col_stars()}
											</th>
											<th scope="col" className="num">
												{m.account_saved_col_week()}
											</th>
											<th scope="col" className="acc-col-wide">
												{m.account_saved_col_trend()}
											</th>
											<th scope="col" className="acc-col-wide">
												{m.account_saved_col_saved()}
											</th>
											<th className="col-shrink" scope="col">
												<span className="sr-only">
													{m.account_saved_col_actions()}
												</span>
											</th>
										</tr>
									</thead>
									<tbody>
										{visible.map((item) => (
											<tr
												key={item.id}
												data-id={item.id}
												aria-selected={selected.includes(item.id)}
											>
												<td className="col-shrink">{pick(item)}</td>
												<td className="acc-cell-repo">
													<RepoLink id={item.id} />
													<span className="acc-desc t-sm t-muted">
														{item.description}
													</span>
												</td>
												<td>
													<LangBadge language={item.language} />
												</td>
												<td className="num">{number(item.stars)}</td>
												<td className="num">
													<Delta value={item.weekGain} />
												</td>
												<td className="acc-col-wide">
													<Trend repo={item} width={96} height={28} />
												</td>
												<td className="acc-col-wide t-sm t-muted">
													<time
														dateTime={item.savedAt}
														title={date(item.savedAt, "datetime")}
														suppressHydrationWarning
													>
														{relative(item.savedAt, { now })}
													</time>
												</td>
												<td className="col-shrink">{rowActions(item)}</td>
											</tr>
										))}
									</tbody>
								</Table>
							)}
						</div>
						{chosen.length ? (
							<section
								className="acc-selbar"
								aria-label={m.account_saved_selection()}
							>
								<span className="acc-selbar__count">
									{plural(
										chosen.length,
										m.account_saved_selected_one,
										m.account_saved_selected_other,
									)}
								</span>
								<div className="acc-selbar__actions">
									<Button
										size="sm"
										iconStart="folder"
										onClick={() => setPicking(chosen)}
									>
										{m.account_saved_add_to()}
									</Button>
									<Button
										size="sm"
										variant="danger-ghost"
										iconStart="trash"
										disabled={!handlers.onRemove}
										onClick={() => remove(chosen)}
									>
										{m.account_saved_remove()}
									</Button>
									<IconButton
										icon="x"
										size="sm"
										label={m.account_saved_clear_sel()}
										onClick={() => {
											setSelected([]);
											refocus();
										}}
									/>
								</div>
							</section>
						) : null}
					</div>
				)}
			</div>
			<CollectionPicker
				ids={picking}
				collections={view.collections}
				onOpenChange={(open) => {
					if (!open) setPicking([]);
				}}
				onPick={
					handlers.onAddToCollection &&
					((collection) => {
						handlers.onAddToCollection?.(collection.id, picking);
						toast(
							plural(
								picking.length,
								(p) =>
									m.account_pick_added_one({ ...p, name: collection.name }),
								(p) =>
									m.account_pick_added_other({ ...p, name: collection.name }),
							),
							{ tone: "pos" },
						);
						setPicking([]);
						setSelected([]);
					})
				}
				onNew={
					handlers.onCreateCollection &&
					(() => {
						setCreating(picking);
						setPicking([]);
					})
				}
			/>
			<CollectionDialog
				open={creating !== null}
				onOpenChange={(open) => {
					if (!open) setCreating(null);
				}}
				takenNames={view.collections.map((collection) => collection.name)}
				onSubmit={
					handlers.onCreateCollection &&
					((draft) => {
						handlers.onCreateCollection?.(draft, creating ?? []);
						setCreating(null);
						setSelected([]);
					})
				}
			/>
		</AccountPage>
	);
}
