import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { AppLink } from "#/app/app-link";
import { useNow } from "#/app/clock";
import { Page, PageHeader } from "#/app/shell/page-header";
import { Icon } from "#/components/icon/icon";
import type { IconName } from "#/components/icon/icon-names";
import { Button } from "#/components/ui/actions";
import { Count } from "#/components/ui/display/badge";
import { Card } from "#/components/ui/display/card";
import { Input, Segmented } from "#/components/ui/inputs";
import { EmptyState } from "#/components/ui/states/empty-state";
import { m } from "#/i18n/paraglide/messages.js";
import { date, number, relative, signed } from "#/lib/format";
import { changeClass } from "../core-screens/change-class";
import "../core-screens/core.css";
import { Highlight } from "./highlight";
import type {
	SearchDigestHit,
	SearchNewsHit,
	SearchRepoHit,
	SearchType,
	SearchView,
} from "./model";
import "./search.css";

const typeLabels: Record<SearchType, () => string> = {
	all: m.core_search_type_all,
	repos: m.core_search_type_repos,
	news: m.core_search_type_news,
	digests: m.core_search_type_digests,
};
const groupLabels = {
	repos: m.core_search_group_repos,
	news: m.core_search_group_news,
	digests: m.core_search_group_digests,
};
const types: SearchType[] = ["all", "repos", "news", "digests"];
/** How many matches a group lists while "All" is chosen. */
const preview = 4;

type Option = {
	id: string;
	href: string;
	icon: IconName;
	label: React.ReactNode;
	sub?: React.ReactNode;
	end?: React.ReactNode;
	language?: string;
	repo?: boolean;
};

/** The search box: its field and the line that names the keys. */
export function SearchBox({
	query,
	onQueryChange,
	onKeyDown,
	expanded,
	activeId,
	listId,
}: {
	query: string;
	onQueryChange: (query: string) => void;
	onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
	expanded?: boolean;
	activeId?: string;
	listId: string;
}) {
	const field = useRef<HTMLInputElement>(null);
	// The field is what the screen is for, so it has the focus when the screen opens, unless a
	// dialog already has it.
	useEffect(() => {
		if (!document.querySelector("dialog[open], [role='dialog']")) {
			field.current?.focus({ preventScroll: true });
		}
	}, []);
	return (
		<div className="core-search__box">
			<span className="av-input-wrap">
				<Icon name="search" size={18} className="av-input-wrap__lead" />
				<Input
					ref={field}
					size="lg"
					type="search"
					role="combobox"
					aria-expanded={expanded ?? false}
					aria-controls={listId}
					aria-autocomplete="list"
					aria-activedescendant={activeId}
					aria-label={m.core_search_label()}
					placeholder={m.core_search_placeholder()}
					autoComplete="off"
					spellCheck={false}
					className="core-search__input"
					value={query}
					onChange={(event) => onQueryChange(event.currentTarget.value)}
					onKeyDown={onKeyDown}
				/>
			</span>
			<p className="t-caption core-search__keys">{m.core_search_keys()}</p>
		</div>
	);
}

/** What to try before anything is typed: a few words, each one a search. */
function Suggestions({ onPick }: { onPick: (query: string) => void }) {
	return (
		<div className="core-suggest">
			<section className="core-suggest__block" aria-labelledby="core-sg-try">
				<h2 className="t-label t-secondary" id="core-sg-try">
					{m.core_search_try()}
				</h2>
				<div className="cluster">
					{m
						.core_search_try_list()
						.split("|")
						.map((word) => (
							<button
								key={word}
								type="button"
								className="av-chip"
								onClick={() => onPick(word)}
							>
								<span>{word}</span>
							</button>
						))}
				</div>
			</section>
		</div>
	);
}

/**
 * The search screen: a field, the kind of result, and the matches in three groups with their
 * counts. Matches are marked in the text; arrow keys move the selection and Enter opens it.
 * The query and the kind live in the address, so `onQueryChange` and `onTypeChange` write there.
 */
export function SearchScreen({
	query,
	type,
	view,
	onQueryChange,
	onTypeChange,
}: {
	query: string;
	type: SearchType;
	/** The matches of `query`; null while nothing is searched. */
	view: SearchView | null;
	onQueryChange: (query: string) => void;
	onTypeChange: (type: SearchType) => void;
}) {
	const listId = useId();
	const now = useNow();
	const [active, setActive] = useState(0);
	const searched = query.trim().length > 0 && view !== null;
	const repos = view?.repos ?? [];
	const news = view?.news ?? [];
	const digests = view?.digests ?? [];
	const counts: Record<SearchType, number> = {
		all: repos.length + news.length + digests.length,
		repos: repos.length,
		news: news.length,
		digests: digests.length,
	};
	const limit = type === "all" ? preview : 50;

	const repoOption = (hit: SearchRepoHit, index: number): Option => ({
		id: `core-sr-r${index}`,
		href: hit.href,
		icon: "git-branch",
		repo: true,
		label: <Highlight text={hit.id} query={query} />,
		sub: <Highlight text={hit.description} query={query} />,
		end: (
			<span className="core-sr__gain">
				<span className={`t-num ${changeClass(hit.weekGain)}`}>
					{signed(hit.weekGain)}
				</span>
				<span className="core-muted">{m.core_unit_week()}</span>
			</span>
		),
	});
	const newsOption = (hit: SearchNewsHit, index: number): Option => ({
		id: `core-sr-n${index}`,
		href: hit.href,
		icon: "newspaper",
		language: hit.language,
		label: <Highlight text={hit.title} query={query} />,
		sub: `${hit.sourceName} · ${hit.language === "vi" ? m.core_lang_vi() : m.core_lang_en()} · ${relative(hit.publishedAt, { now })}`,
	});
	const digestOption = (hit: SearchDigestHit, index: number): Option => ({
		id: `core-sr-d${index}`,
		href: hit.href,
		icon: "book-open",
		label: <Highlight text={hit.headline} query={query} />,
		sub: date(hit.date, "long"),
	});

	const groups = searched
		? [
				{
					key: "repos" as const,
					count: repos.length,
					options: repos.slice(0, limit).map(repoOption),
				},
				{
					key: "news" as const,
					count: news.length,
					options: news.slice(0, limit).map(newsOption),
				},
				{
					key: "digests" as const,
					count: digests.length,
					options: digests.slice(0, limit).map(digestOption),
				},
			].filter(
				(group) => group.count > 0 && (type === "all" || type === group.key),
			)
		: [];
	const flat = groups.flatMap((group) => group.options);
	const current = flat.length ? Math.min(active, flat.length - 1) : -1;

	const keydown = (event: KeyboardEvent<HTMLInputElement>) => {
		if (event.key === "ArrowDown" || event.key === "ArrowUp") {
			event.preventDefault();
			if (!flat.length) return;
			const step = event.key === "ArrowDown" ? 1 : -1;
			setActive((current + step + flat.length) % flat.length);
		} else if (event.key === "Enter") {
			event.preventDefault();
			const option = flat[current];
			if (option) window.location.assign(option.href);
		} else if (event.key === "Escape" && query) {
			event.preventDefault();
			event.stopPropagation();
			onQueryChange("");
		}
	};

	return (
		<Page width="narrow" className="core-page core-search">
			<PageHeader
				title={m.common_route_search()}
				description={m.core_search_lead()}
			/>
			<SearchBox
				query={query}
				onQueryChange={(next) => {
					setActive(0);
					onQueryChange(next);
				}}
				onKeyDown={keydown}
				expanded={searched}
				activeId={flat[current]?.id}
				listId={listId}
			/>
			{searched ? (
				<div className="core-search__types">
					<Segmented
						aria-label={m.core_search_filter()}
						value={type}
						onValueChange={(next) => onTypeChange(next as SearchType)}
						options={types.map((kind) => ({
							value: kind,
							label: `${typeLabels[kind]()} ${number(counts[kind])}`,
							disabled: kind !== "all" && counts[kind] === 0 && kind !== type,
						}))}
					/>
				</div>
			) : null}
			<div
				className="core-search__results"
				id={listId}
				role="listbox"
				aria-label={m.core_search_results()}
			>
				{groups.map((group) => (
					// biome-ignore lint/a11y/useSemanticElements: the group labels a set of options, which a fieldset cannot do.
					<div
						key={group.key}
						className="core-sr__group"
						role="group"
						aria-labelledby={`${listId}-${group.key}`}
					>
						<div className="core-sr__glabel" id={`${listId}-${group.key}`}>
							{groupLabels[group.key]()}
							<Count>{number(group.count)}</Count>
						</div>
						{group.options.map((option) => (
							<AppLink
								key={option.id}
								href={option.href}
								role="option"
								id={option.id}
								aria-selected={flat[current]?.id === option.id}
								className="core-sr__item"
								onPointerMove={() => setActive(flat.indexOf(option))}
							>
								<span className="core-sr__icon">
									<Icon name={option.icon} size={18} />
								</span>
								<span className="core-sr__main">
									<span
										className={`core-sr__label${option.repo ? " t-repo" : ""}`}
										lang={option.language}
									>
										{option.label}
									</span>
									{option.sub ? (
										<span className="core-sr__sub" lang={option.language}>
											{option.sub}
										</span>
									) : null}
								</span>
								{option.end ? (
									<span className="core-sr__end">{option.end}</span>
								) : null}
							</AppLink>
						))}
						{type === "all" && group.count > preview ? (
							<button
								type="button"
								className="core-sr__item core-sr__morelabel"
								onClick={() => onTypeChange(group.key)}
							>
								{m.core_search_show_all({ n: number(group.count) })}
							</button>
						) : null}
					</div>
				))}
			</div>
			<div className="core-search__extra">
				{searched && flat.length === 0 ? (
					<Card className="core-state">
						<EmptyState
							icon="search"
							headingLevel="h2"
							title={m.core_search_none_title({ q: query.trim() })}
							text={
								counts.all > 0 && type !== "all"
									? m.core_search_none_in_type({ n: number(counts.all) })
									: m.core_search_none_text()
							}
							actions={
								<>
									{counts.all > 0 && type !== "all" ? (
										<Button
											variant="primary"
											onClick={() => onTypeChange("all")}
										>
											{m.core_search_search_all()}
										</Button>
									) : null}
									<Button iconStart="x" onClick={() => onQueryChange("")}>
										{m.core_search_clear()}
									</Button>
								</>
							}
						/>
					</Card>
				) : null}
				{searched ? null : <Suggestions onPick={onQueryChange} />}
			</div>
			<p className="sr-only" aria-live="polite">
				{searched
					? flat.length
						? m.core_search_status_some({ n: flat.length })
						: m.core_search_status_none()
					: ""}
			</p>
		</Page>
	);
}
