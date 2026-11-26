import { useId, useState } from "react";
import { Page, PageHeader } from "#/app/shell/page-header";
import { Icon } from "#/components/icon/icon";
import { Button, IconButton } from "#/components/ui/actions";
import { Table, Td, Th } from "#/components/ui/display/table";
import { Banner } from "#/components/ui/feedback/banner";
import { Checkbox, SearchInput, Select, Tabs } from "#/components/ui/inputs";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { date, number, relative } from "#/lib/format";
import {
	count,
	EmptyCard,
	HitCheckbox,
	LangBadge,
	StatusBadge,
	type StatusKind,
	TopicChip,
} from "./admin-parts";
import type { SourceRowView, SourceStatus, SourcesView } from "./model";
import {
	SourceDialog,
	type SourceDialogMode,
	type SourceFormValues,
} from "./source-dialog";

const statusKind: Record<SourceStatus, StatusKind> = {
	approved: "ok",
	pending: "pending",
	failing: "fail",
	disabled: "off",
};
const statusLabel: Record<SourceStatus, () => string> = {
	approved: m.admin_src_status_approved,
	pending: m.admin_src_status_pending,
	failing: m.admin_src_status_failing,
	disabled: m.admin_src_status_disabled,
};
const tabLabel: Record<"all" | SourceStatus, () => string> = {
	all: m.admin_src_tab_all,
	approved: m.admin_src_tab_approved,
	pending: m.admin_src_tab_pending,
	failing: m.admin_src_tab_failing,
	disabled: m.admin_src_tab_disabled,
};
const statuses = ["all", "approved", "pending", "failing", "disabled"] as const;

/** What the screen asks for; each is a no-op in the kit. */
export type SourcesHandlers = {
	onAdd?: () => void;
	onEdit?: (id: string) => void;
	onApprove?: (ids: string[]) => void;
	onDisable?: (ids: string[]) => void;
	onDelete?: (ids: string[]) => void;
	onRetry?: (id: string) => void;
	onTest?: (id: string) => void;
	/** The dialog's save: a new source (`id` null) or changes to one; `approve` also approves it. */
	onSave?: (input: {
		id: string | null;
		values: SourceFormValues;
		approve: boolean;
	}) => void;
	/** The dialog's test fetch of the URL typed so far. */
	onTestUrl?: (url: string) => void;
};

/** A search that ignores case and Vietnamese marks. */
const norm = (text: string) =>
	text
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.replace(/đ/g, "d")
		.replace(/Đ/g, "D")
		.toLowerCase();

function Time({
	iso,
	never,
	now,
}: {
	iso: string | null;
	never: string;
	now: string;
}) {
	if (!iso) return <span className="t-muted adm-never">{never}</span>;
	return (
		<time dateTime={iso} title={date(iso, "datetime")}>
			{relative(iso, { now })}
		</time>
	);
}

function TimeAbsRel({ iso, now }: { iso: string; now: string }) {
	return (
		<time dateTime={iso}>
			{date(iso, "datetime")} · {relative(iso, { now })}
		</time>
	);
}

/** The feed URL in full: it wraps at "/", "?", "&" and "." and never inside a label. */
function UrlField({ source }: { source: SourceRowView }) {
	const match = /^([a-z][a-z0-9+.-]*:\/\/)?([\s\S]*)$/i.exec(source.url);
	const scheme = match?.[1] ?? "";
	const parts = (match?.[2] ?? source.url).split(/(?<=[/?&.])/);
	return (
		<div className="adm-url">
			<div className="adm-url__field">
				<span className="sr-only">
					{m.admin_src_url_label({ name: source.name })}:{" "}
				</span>
				<p className="adm-url__box" title={source.url}>
					<span className="adm-url__text" translate="no">
						{scheme}
						{parts.map((part, i) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: the parts of a fixed string never reorder.
							<span key={i}>
								{i > 0 || scheme ? <wbr /> : null}
								{part}
							</span>
						))}
					</span>
				</p>
				<IconButton
					icon="copy"
					size="sm"
					label={m.admin_src_url_copy({ name: source.name })}
				/>
			</div>
		</div>
	);
}

function LicenceFlag({ source }: { source: SourceRowView }) {
	if (source.licence) return null;
	return (
		<span className="adm-flag">
			<Icon name="alert-triangle" size={14} />
			{m.admin_src_no_licence()}
		</span>
	);
}

function SourceMeta({
	source,
	withLicence,
}: {
	source: SourceRowView;
	withLicence: boolean;
}) {
	return (
		<div className="adm-src-meta">
			<TopicChip topic={source.topic} />
			{source.proposedBy ? (
				<span className="t-caption">
					{m.admin_src_proposed_by({ name: source.proposedBy })}
				</span>
			) : null}
			{withLicence ? <LicenceFlag source={source} /> : null}
		</div>
	);
}

/** The one action a source's state calls for. */
function PrimaryAction({
	source,
	handlers,
}: {
	source: SourceRowView;
	handlers: SourcesHandlers;
}) {
	const { name, id } = source;
	if (source.status === "failing") {
		return (
			<Button
				size="sm"
				iconStart="refresh"
				aria-label={m.admin_src_act_retry_label({ name })}
				onClick={() => handlers.onRetry?.(id)}
			>
				{m.admin_src_act_retry()}
			</Button>
		);
	}
	if (source.status === "pending" || source.status === "disabled") {
		const pending = source.status === "pending";
		return (
			<Button
				size="sm"
				iconStart={pending ? "check" : "play"}
				aria-label={(pending
					? m.admin_src_act_approve_label
					: m.admin_src_act_enable_label)({ name })}
				onClick={() => handlers.onApprove?.([id])}
			>
				{pending ? m.admin_src_act_approve() : m.admin_src_act_enable()}
			</Button>
		);
	}
	return (
		<Button
			size="sm"
			iconStart="activity"
			aria-label={m.admin_src_act_test_label({ name })}
			onClick={() => handlers.onTest?.(id)}
		>
			{m.admin_src_act_test()}
		</Button>
	);
}

/** Why a failing source fails: when the run started, when it tries again and what came back. */
function FailureBlock({
	source,
	inCard,
	now,
	handlers,
}: {
	source: SourceRowView;
	inCard: boolean;
	now: string;
	handlers: SourcesHandlers;
}) {
	const failure = source.failure;
	if (!failure) return null;
	return (
		<div className="adm-fail">
			{inCard ? null : (
				<span className="sr-only">
					{m.admin_src_fail_for({ name: source.name })}
				</span>
			)}
			<div className="adm-err-line">
				<Icon name="alert-circle" size={14} />
				<span>
					{m.admin_src_error_line({
						error: source.error ?? "",
						n: number(source.failures),
					})}
				</span>
			</div>
			<dl className="adm-fail__dl">
				<div>
					<dt>{m.admin_src_fail_first()}</dt>
					<dd>
						{failure.firstFailedAt ? (
							<TimeAbsRel iso={failure.firstFailedAt} now={now} />
						) : (
							m.admin_src_fail_unknown()
						)}
					</dd>
				</div>
				<div>
					<dt>{m.admin_src_fail_next()}</dt>
					<dd>
						{failure.nextRetryAt ? (
							<TimeAbsRel iso={failure.nextRetryAt} now={now} />
						) : (
							m.admin_src_fail_unknown()
						)}
					</dd>
				</div>
			</dl>
			<div className="adm-fail__actions">
				{inCard ? null : <PrimaryAction source={source} handlers={handlers} />}
				<Button
					size="sm"
					iconStart="pause"
					aria-label={m.admin_src_act_disable_label({ name: source.name })}
					onClick={() => handlers.onDisable?.([source.id])}
				>
					{m.admin_src_act_disable()}
				</Button>
			</div>
			{failure.response ? (
				<details className="adm-fail__resp">
					<summary className="adm-fail__label">
						<Icon name="chevron-right" size={14} />
						<span>{m.admin_src_fail_response()}</span>
					</summary>
					<pre className="adm-fail__pre">
						<code>{failure.response}</code>
					</pre>
				</details>
			) : null}
		</div>
	);
}

function RowMenuButton({
	source,
	handlers,
}: {
	source: SourceRowView;
	handlers: SourcesHandlers;
}) {
	return (
		<IconButton
			icon="more-vertical"
			size="sm"
			label={m.admin_src_menu({ name: source.name })}
			onClick={() => handlers.onEdit?.(source.id)}
		/>
	);
}

function SourceCard({
	source,
	selected,
	onSelect,
	now,
	handlers,
}: {
	source: SourceRowView;
	selected: boolean;
	onSelect: (on: boolean) => void;
	now: string;
	handlers: SourcesHandlers;
}) {
	const failing = source.status === "failing";
	return (
		<li
			className={cn("adm-card", selected && "is-selected")}
			data-id={source.id}
		>
			<div className="adm-card__head has-check">
				<div className="adm-card__check">
					<HitCheckbox
						aria-label={m.admin_src_select({ name: source.name })}
						checked={selected}
						onCheckedChange={onSelect}
					/>
				</div>
				<div className="adm-card__title">
					<h2 className="adm-src-name adm-card__name">{source.name}</h2>
				</div>
				<div className="adm-card__menu">
					<RowMenuButton source={source} handlers={handlers} />
				</div>
				<div className="adm-card__state">
					<StatusBadge kind={statusKind[source.status]}>
						{statusLabel[source.status]()}
					</StatusBadge>
					<div className="adm-card__action">
						<PrimaryAction source={source} handlers={handlers} />
					</div>
				</div>
			</div>
			<div className="adm-card__body">
				<UrlField source={source} />
				<SourceMeta source={source} withLicence />
			</div>
			<dl className="adm-card__facts">
				<div>
					<dt>{m.admin_src_col_lang()}</dt>
					<dd>
						<LangBadge lang={source.lang} />
					</dd>
				</div>
				<div>
					<dt>{m.admin_src_col_last_attempt()}</dt>
					<dd>
						<Time
							iso={source.lastAttempt}
							never={m.admin_src_never_tried()}
							now={now}
						/>
					</dd>
				</div>
				<div>
					<dt>{m.admin_src_col_last_success()}</dt>
					<dd>
						<span className={failing ? "adm-stale" : undefined}>
							<Time
								iso={source.lastSuccess}
								never={m.admin_src_never()}
								now={now}
							/>
						</span>
					</dd>
				</div>
				<div>
					<dt>{m.admin_src_col_per_day()}</dt>
					<dd>
						<span className="t-num">
							{number(source.itemsPerDay, { maximumFractionDigits: 1 })}
						</span>
					</dd>
				</div>
			</dl>
			{failing ? (
				<FailureBlock source={source} inCard now={now} handlers={handlers} />
			) : null}
		</li>
	);
}

function SourceRows({
	source,
	selected,
	onSelect,
	now,
	handlers,
}: {
	source: SourceRowView;
	selected: boolean;
	onSelect: (on: boolean) => void;
	now: string;
	handlers: SourcesHandlers;
}) {
	const failing = source.status === "failing";
	return (
		<>
			<tr
				className={failing ? "adm-src-row--fail" : undefined}
				aria-selected={selected || undefined}
				data-id={source.id}
			>
				<Td shrink>
					<HitCheckbox
						aria-label={m.admin_src_select({ name: source.name })}
						checked={selected}
						onCheckedChange={onSelect}
					/>
				</Td>
				<Td className="adm-src-cell">
					<div className="adm-src-head">
						<span className="adm-src-name">{source.name}</span>
						<SourceMeta source={source} withLicence={false} />
					</div>
					<UrlField source={source} />
				</Td>
				<Td>
					<LangBadge lang={source.lang} />
				</Td>
				<Td>
					<div className="adm-src-state">
						<StatusBadge kind={statusKind[source.status]}>
							{statusLabel[source.status]()}
						</StatusBadge>
						<LicenceFlag source={source} />
					</div>
				</Td>
				<Td className="adm-nowrap t-secondary">
					<Time
						iso={source.lastAttempt}
						never={m.admin_src_never_tried()}
						now={now}
					/>
				</Td>
				<Td className={cn("adm-nowrap", failing ? "adm-stale" : "t-secondary")}>
					<Time
						iso={source.lastSuccess}
						never={m.admin_src_never()}
						now={now}
					/>
				</Td>
				<Td numeric>
					{number(source.itemsPerDay, { maximumFractionDigits: 1 })}
				</Td>
				<Td shrink>
					<div className="adm-row-actions">
						{failing ? null : (
							<PrimaryAction source={source} handlers={handlers} />
						)}
						<RowMenuButton source={source} handlers={handlers} />
					</div>
				</Td>
			</tr>
			{failing ? (
				<tr className={cn("adm-fail-row", selected && "is-selected")}>
					<td className="col-shrink" />
					<td colSpan={7}>
						<FailureBlock
							source={source}
							inCard={false}
							now={now}
							handlers={handlers}
						/>
					</td>
				</tr>
			) : null}
		</>
	);
}

/** The RSS registry. Writes go through the handler props, which the kit leaves as no-ops. */
export function SourcesScreen({
	view,
	initialStatus = "all",
	...handlers
}: {
	view: SourcesView;
	initialStatus?: "all" | SourceStatus;
} & SourcesHandlers) {
	const panelId = useId();
	const [status, setStatus] = useState<"all" | SourceStatus>(initialStatus);
	const [lang, setLang] = useState("all");
	const [query, setQuery] = useState("");
	const [selected, setSelected] = useState<Set<string>>(new Set());
	const [dialog, setDialog] = useState<{
		mode: SourceDialogMode;
		source: SourceRowView | null;
	} | null>(null);
	const { sources, now } = view;
	// Adding and editing open the dialog; a source without a licence note is approved in it.
	const wired: SourcesHandlers = {
		...handlers,
		onAdd: () => {
			setDialog({ mode: "add", source: null });
			handlers.onAdd?.();
		},
		onEdit: (id) => {
			setDialog({
				mode: "edit",
				source: sources.find((s) => s.id === id) ?? null,
			});
			handlers.onEdit?.(id);
		},
		onApprove: (ids) => {
			const only =
				ids.length === 1 ? sources.find((s) => s.id === ids[0]) : null;
			if (only && !only.licence) setDialog({ mode: "approve", source: only });
			else handlers.onApprove?.(ids);
		},
	};

	const rows = sources.filter((s) => {
		const q = norm(query.trim());
		return (
			(status === "all" || s.status === status) &&
			(lang === "all" || s.lang === lang) &&
			(!q || norm(`${s.name} ${s.url}`).includes(q))
		);
	});
	const chosen = sources.filter((s) => selected.has(s.id));
	const approvable = chosen.filter(
		(s) => s.status === "pending" || s.status === "disabled",
	);
	const disableable = chosen.filter((s) => s.status !== "disabled");
	const allSelected = rows.length > 0 && rows.every((s) => selected.has(s.id));
	const someSelected = !allSelected && rows.some((s) => selected.has(s.id));
	const toggle = (id: string, on: boolean) =>
		setSelected((current) => {
			const next = new Set(current);
			if (on) next.add(id);
			else next.delete(id);
			return next;
		});
	const toggleAll = (on: boolean) =>
		setSelected((current) => {
			const next = new Set(current);
			for (const s of rows) {
				if (on) next.add(s.id);
				else next.delete(s.id);
			}
			return next;
		});
	const countOf = (st: "all" | SourceStatus) =>
		sources.filter((s) => st === "all" || s.status === st).length;

	return (
		<Page width="wide" className="adm">
			<PageHeader
				title={m.common_route_admin_sources()}
				description={m.admin_src_lead()}
				actions={
					<Button variant="primary" iconStart="plus" onClick={wired.onAdd}>
						{m.admin_src_add()}
					</Button>
				}
			/>
			<div className="adm-host">
				<Banner
					tone="neutral"
					icon="lock"
					title={m.admin_src_restricted_title()}
					text={m.admin_src_restricted_text({
						names: view.restricted.join(", "),
					})}
				/>
				<div className="adm-toolbar">
					<div className="adm-toolbar__tabs">
						<Tabs
							aria-label={m.admin_src_filter_status()}
							value={status}
							onValueChange={(next) => {
								setStatus(next as "all" | SourceStatus);
								setSelected(new Set());
							}}
							items={statuses.map((st) => ({
								value: st,
								label: tabLabel[st](),
								count: countOf(st),
							}))}
						/>
					</div>
					<div className="adm-toolbar__filters">
						<SearchInput
							className="av-input--sm adm-search"
							aria-label={m.admin_src_filter_search()}
							placeholder={m.admin_src_filter_search_ph()}
							value={query}
							onChange={(event) => setQuery(event.target.value)}
						/>
						<Select
							size="sm"
							aria-label={m.admin_src_filter_lang()}
							value={lang}
							onValueChange={(next) => {
								setLang(next);
								setSelected(new Set());
							}}
							options={[
								{ value: "all", label: m.admin_filter_all_langs() },
								{ value: "vi", label: m.core_lang_vi() },
								{ value: "en", label: m.core_lang_en() },
							]}
						/>
					</div>
				</div>
				<div className="adm-tabpanel" id={panelId}>
					<div>
						{chosen.length ? (
							<section className="adm-bulk" aria-label={m.admin_bulk_label()}>
								<span className="adm-bulk__count" aria-live="polite">
									{m.admin_bulk_selected({ n: chosen.length })}
								</span>
								<div className="adm-bulk__actions">
									<Button
										size="sm"
										iconStart="check"
										disabled={!approvable.length}
										onClick={() =>
											wired.onApprove?.(approvable.map((s) => s.id))
										}
									>
										{m.admin_src_bulk_approve({ n: approvable.length })}
									</Button>
									<Button
										size="sm"
										iconStart="pause"
										disabled={!disableable.length}
										onClick={() =>
											handlers.onDisable?.(disableable.map((s) => s.id))
										}
									>
										{m.admin_src_bulk_disable({ n: disableable.length })}
									</Button>
									<Button
										size="sm"
										variant="danger-ghost"
										iconStart="trash"
										onClick={() => handlers.onDelete?.(chosen.map((s) => s.id))}
									>
										{m.admin_src_bulk_delete({ n: chosen.length })}
									</Button>
									<Button
										size="sm"
										variant="ghost"
										onClick={() => setSelected(new Set())}
									>
										{m.admin_bulk_clear()}
									</Button>
								</div>
							</section>
						) : null}
					</div>
					{!sources.length ? (
						<div className="card">
							<EmptyCard
								icon="rss"
								title={m.admin_src_empty_title()}
								text={m.admin_src_empty_text()}
							/>
						</div>
					) : !rows.length ? (
						<div className="card">
							<EmptyCard
								icon="filter"
								title={m.admin_filter_none_title()}
								text={m.admin_src_none_text()}
							/>
						</div>
					) : (
						<>
							<div className="adm-wide-only">
								<Table
									caption={m.admin_src_caption({ n: rows.length })}
									compact
									className="adm-tbl adm-src-wrap"
								>
									<thead>
										<tr>
											<Th shrink>
												<HitCheckbox
													aria-label={m.admin_src_select_all()}
													checked={allSelected}
													indeterminate={someSelected}
													onCheckedChange={toggleAll}
												/>
											</Th>
											<Th>{m.admin_src_col_source()}</Th>
											<Th className="adm-th-wrap adm-th-narrow">
												{m.admin_src_col_lang()}
											</Th>
											<Th>{m.admin_src_col_status()}</Th>
											<Th className="adm-th-wrap">
												{m.admin_src_col_last_attempt()}
											</Th>
											<Th className="adm-th-wrap">
												{m.admin_src_col_last_success()}
											</Th>
											<Th numeric className="adm-th-wrap">
												{m.admin_src_col_per_day()}
											</Th>
											<Th shrink>
												<span className="sr-only">{m.admin_col_actions()}</span>
											</Th>
										</tr>
									</thead>
									<tbody>
										{rows.map((source) => (
											<SourceRows
												key={source.id}
												source={source}
												selected={selected.has(source.id)}
												onSelect={(on) => toggle(source.id, on)}
												now={now}
												handlers={wired}
											/>
										))}
									</tbody>
								</Table>
							</div>
							<div className="adm-cards-wrap adm-narrow-only">
								<div className="adm-cards-bar">
									<Checkbox
										label={m.admin_src_select_all_n({ n: number(rows.length) })}
										checked={allSelected}
										indeterminate={someSelected}
										onCheckedChange={toggleAll}
									/>
								</div>
								<ul
									className="adm-cards"
									aria-label={count(
										rows.length,
										m.admin_src_cards_one,
										m.admin_src_cards_other,
									)}
								>
									{rows.map((source) => (
										<SourceCard
											key={source.id}
											source={source}
											selected={selected.has(source.id)}
											onSelect={(on) => toggle(source.id, on)}
											now={now}
											handlers={wired}
										/>
									))}
								</ul>
							</div>
						</>
					)}
				</div>
			</div>
			{dialog ? (
				<SourceDialog
					key={`${dialog.mode}-${dialog.source?.id ?? "new"}`}
					mode={dialog.mode}
					source={dialog.source}
					otherUrls={sources
						.filter((s) => s.id !== dialog.source?.id)
						.map((s) => s.url)}
					onSave={(values, approve) =>
						handlers.onSave?.({
							id: dialog.source?.id ?? null,
							values,
							approve,
						})
					}
					onTest={handlers.onTestUrl}
					onClose={() => setDialog(null)}
				/>
			) : null}
		</Page>
	);
}
