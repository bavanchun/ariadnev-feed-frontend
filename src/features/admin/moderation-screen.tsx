import { useRef, useState } from "react";
import { AppLink } from "#/app/app-link";
import { Page, PageHeader } from "#/app/shell/page-header";
import { useScreenShortcut } from "#/app/shortcuts/use-screen-shortcut";
import { Icon } from "#/components/icon/icon";
import type { IconName } from "#/components/icon/icon-names";
import { Button, buttonVariants } from "#/components/ui/actions";
import { Badge } from "#/components/ui/display/badge";
import {
	colourClass,
	sourceColour,
} from "#/components/ui/display/colour-policy";
import { Kbd } from "#/components/ui/display/kbd";
import { Field, Segmented, Select, Tabs } from "#/components/ui/inputs";
import { Sheet } from "#/components/ui/overlays/sheet";
import { useMediaQuery } from "#/components/ui/overlays/use-media-query";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { date, relative } from "#/lib/format";
import { count, EmptyCard, HitCheckbox, LangBadge } from "./admin-parts";
import { relMid } from "./attention";
import type {
	ModerationItemView,
	ModerationKind,
	ModerationReason,
	ModerationState,
	ModerationView,
} from "./model";

/** What the screen asks for; each is a no-op in the kit. */
export type ModerationHandlers = {
	onApprove?: (ids: string[]) => void;
	onHide?: (ids: string[], reason: ModerationReason) => void;
	onPin?: (ids: string[]) => void;
	onReopen?: (id: string) => void;
	/** A source proposal is approved from Sources, where its licence note is recorded. */
	onApproveSource?: (id: string) => void;
	onUndo?: () => void;
};

const hideReasons = [
	"duplicate",
	"spam",
	"off-topic",
	"paywalled",
	"broken-link",
	"licence",
	"star-anomaly",
	"other",
] as const satisfies ModerationReason[];

const reasonLabel: Record<ModerationReason, () => string> = {
	duplicate: m.admin_reason_duplicate,
	spam: m.admin_reason_spam,
	"off-topic": m.admin_reason_off_topic,
	paywalled: m.admin_reason_paywalled,
	"broken-link": m.admin_reason_broken_link,
	licence: m.admin_reason_licence,
	"star-anomaly": m.admin_reason_star_anomaly,
	"new-source": m.admin_reason_new_source,
	other: m.admin_reason_other,
};
const hideAs: Record<(typeof hideReasons)[number], () => string> = {
	duplicate: m.admin_mod_act_hide_as_duplicate,
	spam: m.admin_mod_act_hide_as_spam,
	"off-topic": m.admin_mod_act_hide_as_off_topic,
	paywalled: m.admin_mod_act_hide_as_paywalled,
	"broken-link": m.admin_mod_act_hide_as_broken_link,
	licence: m.admin_mod_act_hide_as_licence,
	"star-anomaly": m.admin_mod_act_hide_as_star_anomaly,
	other: m.admin_mod_act_hide_as_other,
};
const reasonIcon: Record<ModerationReason, IconName> = {
	duplicate: "copy",
	spam: "ban",
	"off-topic": "filter",
	paywalled: "lock",
	"broken-link": "link",
	licence: "shield",
	"star-anomaly": "star",
	"new-source": "plus",
	other: "flag",
};
const kindIcon: Record<ModerationKind, IconName> = {
	news: "newspaper",
	source: "rss",
	repo: "git-branch",
};
const kindLabel: Record<ModerationKind, () => string> = {
	news: m.admin_mod_kind_news,
	source: m.admin_mod_kind_source,
	repo: m.admin_mod_kind_repo,
};
const kindFilterLabel: Record<"all" | ModerationKind, () => string> = {
	all: m.admin_mod_kind_all_all,
	news: m.admin_mod_kind_all_news,
	source: m.admin_mod_kind_all_source,
	repo: m.admin_mod_kind_all_repo,
};
const stateLabel: Record<Exclude<ModerationState, "open">, () => string> = {
	approved: m.admin_mod_state_approved,
	hidden: m.admin_mod_state_hidden,
	pinned: m.admin_mod_state_pinned,
};
const stateIcon: Record<Exclude<ModerationState, "open">, IconName> = {
	approved: "check-circle",
	hidden: "eye-off",
	pinned: "pin",
};

/** Flags whose reason already decides the outcome: hiding is the expected action. */
const preselectHide: ModerationReason[] = ["duplicate", "spam"];

/** In the queue the colour dimension is the source, so reasons and outcomes are neutral. */
function NeutralBadge({
	icon,
	children,
}: {
	icon: IconName;
	children: string;
}) {
	return (
		<Badge tone="outline" icon={icon} className="adm-status">
			{children}
		</Badge>
	);
}

function Origin({ kind, name }: { kind: string; name: string }) {
	const hue = sourceColour(kind);
	return (
		<span className="adm-origin">
			<span
				className={cn("adm-src-dot", hue !== 0 && colourClass(hue))}
				aria-hidden="true"
			/>
			{name}
		</span>
	);
}

function ReasonOrState({ item }: { item: ModerationItemView }) {
	if (item.state === "open") {
		return (
			<NeutralBadge icon={reasonIcon[item.reason]}>
				{reasonLabel[item.reason]()}
			</NeutralBadge>
		);
	}
	return (
		<NeutralBadge icon={stateIcon[item.state]}>
			{stateLabel[item.state]()}
		</NeutralBadge>
	);
}

function Preview({
	item,
	now,
	reason,
	onReason,
	onAct,
	onReopen,
	refs,
	heading,
}: {
	item: ModerationItemView;
	now: string;
	reason: ModerationReason;
	onReason: (reason: ModerationReason) => void;
	onAct: (action: "approve" | "hide" | "pin") => void;
	onReopen: () => void;
	refs?: {
		approve: React.RefObject<HTMLButtonElement | null>;
		hide: React.RefObject<HTMLButtonElement | null>;
		pin: React.RefObject<HTMLButtonElement | null>;
	};
	/** The title is the sheet's own when the preview sits in a sheet. */
	heading: boolean;
}) {
	const approveLabel =
		item.kind === "source"
			? m.admin_mod_act_approve_source()
			: item.kind === "repo"
				? m.admin_mod_act_keep_repo()
				: m.admin_mod_act_approve();
	const hideLabel =
		item.kind === "repo"
			? m.admin_mod_act_exclude_repo()
			: m.admin_mod_act_hide();
	const preHide = item.kind !== "repo" && preselectHide.includes(item.reason);
	const hideKey = (hideReasons as readonly string[]).includes(reason)
		? (reason as (typeof hideReasons)[number])
		: "other";
	const approve = (
		<Button
			ref={refs?.approve}
			variant={preHide ? "secondary" : "primary"}
			iconStart="check"
			onClick={() => onAct("approve")}
		>
			{approveLabel}
		</Button>
	);
	const hide = (
		<Button
			ref={refs?.hide}
			variant={preHide ? "primary" : "secondary"}
			iconStart="eye-off"
			onClick={() => onAct("hide")}
		>
			{preHide ? hideAs[hideKey]() : hideLabel}
		</Button>
	);
	const pinNote = `adm-pin-note-${item.id}`;
	return (
		<div className="adm-preview">
			{heading ? (
				<h2
					className="adm-preview__title"
					lang={item.lang}
					id="adm-preview-title"
				>
					{item.title}
				</h2>
			) : null}
			<div className="adm-preview__meta">
				<NeutralBadge icon={kindIcon[item.kind]}>
					{kindLabel[item.kind]()}
				</NeutralBadge>
				<NeutralBadge icon={reasonIcon[item.reason]}>
					{reasonLabel[item.reason]()}
				</NeutralBadge>
			</div>
			<p className="adm-preview__excerpt" lang={item.lang}>
				{item.excerpt}
			</p>
			{item.original ? (
				<section className="adm-orig" aria-labelledby={`adm-orig-${item.id}`}>
					<h3 className="adm-orig__label" id={`adm-orig-${item.id}`}>
						<Icon name="copy" size={14} />
						<span>{m.admin_mod_dup_title()}</span>
					</h3>
					<p className="adm-orig__title" lang={item.original.lang}>
						{item.original.title}
					</p>
					<p className="adm-orig__meta">
						<Origin
							kind={item.original.sourceKind}
							name={item.original.origin}
						/>
						<LangBadge lang={item.original.lang} />
						<time
							dateTime={item.original.at}
							title={date(item.original.at, "datetime")}
						>
							{relative(item.original.at, { now })}
						</time>
					</p>
					{item.original.excerpt ? (
						<p className="adm-orig__excerpt" lang={item.original.lang}>
							{item.original.excerpt}
						</p>
					) : null}
					<AppLink
						className={buttonVariants({ variant: "link" })}
						href={item.original.href}
					>
						{m.admin_mod_dup_open()}
						<Icon name="arrow-right" size={16} />
					</AppLink>
				</section>
			) : null}
			<dl className="adm-dl">
				<div>
					<dt>{m.admin_mod_origin()}</dt>
					<dd>
						<Origin kind={item.sourceKind} name={item.origin} />
					</dd>
				</div>
				<div>
					<dt>{m.admin_mod_original_lang()}</dt>
					<dd>{item.lang === "vi" ? m.core_lang_vi() : m.core_lang_en()}</dd>
				</div>
				<div>
					<dt>{m.admin_mod_flagged_by()}</dt>
					<dd>{item.flaggedBy ?? m.admin_mod_by_system()}</dd>
				</div>
				<div>
					<dt>{m.admin_mod_flagged_at()}</dt>
					<dd>
						<time dateTime={item.flaggedAt}>
							{date(item.flaggedAt, "datetime")} ·{" "}
							{relative(item.flaggedAt, { now })}
						</time>
					</dd>
				</div>
				<div>
					<dt>{m.admin_mod_item_id()}</dt>
					<dd className="t-mono">{item.id}</dd>
				</div>
			</dl>
			{item.kind === "source" ? (
				<AppLink
					className={buttonVariants({ variant: "link" })}
					href="/admin/sources?status=pending"
				>
					{m.admin_mod_open_sources()}
					<Icon name="arrow-right" size={16} />
				</AppLink>
			) : null}
			{item.state === "open" ? (
				<div className="adm-preview__actions">
					<Field
						label={m.admin_mod_hide_reason()}
						className="adm-preview__reason"
					>
						<Select
							value={hideKey}
							onValueChange={(next) => onReason(next as ModerationReason)}
							options={hideReasons.map((r) => ({
								value: r,
								label: reasonLabel[r](),
							}))}
						/>
					</Field>
					<div className="adm-preview__buttons">
						{preHide ? hide : approve}
						{preHide ? approve : hide}
						<Button
							ref={refs?.pin}
							iconStart="pin"
							disabled={item.kind !== "news"}
							aria-describedby={item.kind !== "news" ? pinNote : undefined}
							onClick={() => onAct("pin")}
						>
							{m.admin_mod_act_pin()}
						</Button>
					</div>
					{preHide ? (
						<p className="t-caption">
							{m.admin_mod_pre_hide_note({
								reason: reasonLabel[item.reason](),
							})}
						</p>
					) : null}
					{item.kind !== "news" ? (
						<p className="t-caption" id={pinNote}>
							{m.admin_mod_pin_only_news()}
						</p>
					) : null}
				</div>
			) : (
				<div className="adm-preview__actions">
					<div className="cluster">
						<NeutralBadge icon={stateIcon[item.state]}>
							{stateLabel[item.state]()}
						</NeutralBadge>
						{item.state === "hidden" ? (
							<span className="t-sm t-secondary">
								{m.admin_mod_hidden_for({
									reason: reasonLabel[item.hideReason](),
								})}
							</span>
						) : null}
					</div>
					<Button iconStart="undo" onClick={onReopen}>
						{m.admin_mod_reopen()}
					</Button>
				</div>
			)}
		</div>
	);
}

type Decision = {
	state: ModerationState;
	hideReason: ModerationReason;
	resolvedAt: string | null;
};
type Historic = {
	action: string;
	prev: { id: string; decision: Decision | null }[];
};

/**
 * The moderation queue: the waiting items, the selected item's panel and the keys a, h, p, x
 * and u that act on it. Decisions go through the handler props and are also kept in the screen,
 * so the queue moves on at once; the kit leaves the handlers as no-ops and shows the same.
 */
export function ModerationScreen({
	view,
	...handlers
}: { view: ModerationView } & ModerationHandlers) {
	const { now } = view;
	const [tab, setTab] = useState<"open" | "done">("open");
	const [kind, setKind] = useState<"all" | ModerationKind>("all");
	const [decisions, setDecisions] = useState<Record<string, Decision>>({});
	const [history, setHistory] = useState<Historic[]>([]);
	const [checked, setChecked] = useState<Set<string>>(new Set());
	const [reasons, setReasons] = useState<Record<string, ModerationReason>>({});
	const [sheetOpen, setSheetOpen] = useState(false);
	const split = useMediaQuery("(min-width: 1024px)");
	const approveRef = useRef<HTMLButtonElement>(null);
	const hideRef = useRef<HTMLButtonElement>(null);
	const pinRef = useRef<HTMLButtonElement>(null);
	const undoRef = useRef<HTMLButtonElement>(null);
	const [selectedId, setSelectedId] = useState<string | null>(
		view.items.filter((i) => i.state === "open").sort(byFlagged)[0]?.id ?? null,
	);

	const items: ModerationItemView[] = view.items.map((item) => {
		const d = decisions[item.id];
		return d
			? {
					...item,
					state: d.state,
					hideReason: d.hideReason,
					resolvedAt: d.resolvedAt,
				}
			: item;
	});
	const openItems = items.filter((i) => i.state === "open");
	const visible = items
		.filter(
			(i) =>
				(tab === "open" ? i.state === "open" : i.state !== "open") &&
				(kind === "all" || i.kind === kind),
		)
		.sort(tab === "open" ? byFlagged : byResolved);
	const selected =
		visible.find((i) => i.id === selectedId) ?? visible[0] ?? null;

	const reasonOf = (item: ModerationItemView): ModerationReason =>
		reasons[item.id] ??
		((hideReasons as readonly string[]).includes(item.reason)
			? item.reason
			: "other");

	function move(delta: number) {
		if (!visible.length) return;
		const at = visible.findIndex((i) => i.id === selected?.id);
		const next = Math.max(
			0,
			Math.min(visible.length - 1, at < 0 ? 0 : at + delta),
		);
		setSelectedId(visible[next]?.id ?? null);
	}

	function toggleCheck(id: string) {
		setChecked((current) => {
			const next = new Set(current);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	}

	function act(
		ids: string[],
		action: "approve" | "hide" | "pin",
		reason: ModerationReason = "other",
	) {
		let targets = ids
			.map((id) => items.find((i) => i.id === id))
			.filter((i): i is ModerationItemView => !!i && i.state === "open");
		if (action === "approve") {
			const proposals = targets.filter((i) => i.kind === "source");
			if (proposals.length && targets.length === 1) {
				handlers.onApproveSource?.((proposals[0] as ModerationItemView).id);
				return;
			}
			targets = targets.filter((i) => i.kind !== "source");
		}
		if (action === "pin") targets = targets.filter((i) => i.kind === "news");
		if (!targets.length) return;
		const resolvedAt = now;
		const state: ModerationState =
			action === "approve"
				? "approved"
				: action === "hide"
					? "hidden"
					: "pinned";
		const prev = targets.map((i) => ({
			id: i.id,
			decision: decisions[i.id] ?? null,
		}));
		setDecisions((current) => {
			const next = { ...current };
			for (const i of targets) {
				next[i.id] = {
					state,
					hideReason: action === "hide" ? reason : i.hideReason,
					resolvedAt,
				};
			}
			return next;
		});
		setHistory((h) => [...h, { action, prev }]);
		// The queue moves on to the item after the decided one.
		if (tab === "open") {
			const before = openItems
				.filter((i) => kind === "all" || i.kind === kind)
				.sort(byFlagged);
			const first = targets[0] as ModerationItemView;
			const at = before.findIndex((i) => i.id === first.id);
			const rest = before.filter((i) => !targets.some((t) => t.id === i.id));
			setSelectedId(rest[Math.min(at, rest.length - 1)]?.id ?? null);
		}
		setChecked((current) => {
			const next = new Set(current);
			for (const i of targets) next.delete(i.id);
			return next;
		});
		const ofTargets = targets.map((i) => i.id);
		if (action === "approve") handlers.onApprove?.(ofTargets);
		else if (action === "hide") handlers.onHide?.(ofTargets, reason);
		else handlers.onPin?.(ofTargets);
	}

	function undo() {
		const last = history.at(-1);
		if (!last) return;
		setHistory((h) => h.slice(0, -1));
		setDecisions((current) => {
			const next = { ...current };
			for (const p of last.prev) {
				if (p.decision) next[p.id] = p.decision;
				else delete next[p.id];
			}
			return next;
		});
		if (tab === "open") setSelectedId(last.prev[0]?.id ?? null);
		handlers.onUndo?.();
	}

	function reopen(item: ModerationItemView) {
		setDecisions((current) => {
			const next = { ...current };
			delete next[item.id];
			return next;
		});
		handlers.onReopen?.(item.id);
	}

	// The keys act on the selected item; the shortcut layer keeps them out of fields, dialogs
	// and a pending `g` sequence, and while single-key shortcuts are off.
	const current = selected && selected.state === "open" ? selected : null;
	useScreenShortcut("j", () => move(1), { description: m.admin_mod_keys_move });
	useScreenShortcut("k", () => move(-1), {
		description: m.admin_mod_keys_move,
	});
	useScreenShortcut("a", () => current && act([current.id], "approve"), {
		description: m.admin_mod_keys_approve,
		target: approveRef,
		enabled: !!current,
	});
	useScreenShortcut(
		"h",
		() => current && act([current.id], "hide", reasonOf(current)),
		{ description: m.admin_mod_keys_hide, target: hideRef, enabled: !!current },
	);
	useScreenShortcut("p", () => current && act([current.id], "pin"), {
		description: m.admin_mod_keys_pin,
		target: pinRef,
		enabled: !!current && current.kind === "news",
	});
	useScreenShortcut("x", () => selected && toggleCheck(selected.id), {
		description: m.admin_mod_keys_select,
		enabled: !!selected,
	});
	useScreenShortcut("u", undo, {
		description: m.admin_mod_keys_undo,
		target: undoRef,
		enabled: history.length > 0,
	});

	const oldest = openItems.map((i) => i.flaggedAt).sort()[0];
	const lead = openItems.length
		? count(
				openItems.length,
				(v) =>
					m.admin_mod_lead_one({ ...v, time: relMid(oldest as string, now) }),
				(v) =>
					m.admin_mod_lead_other({ ...v, time: relMid(oldest as string, now) }),
			)
		: m.admin_mod_lead_empty();

	const bulkItems = items.filter((i) => checked.has(i.id));
	const bulkOpen = bulkItems.filter((i) => i.state === "open");
	const bulkPinnable = bulkOpen.filter((i) => i.kind === "news");
	const preview = selected ? (
		<Preview
			item={selected}
			now={now}
			reason={reasonOf(selected)}
			onReason={(r) => setReasons((all) => ({ ...all, [selected.id]: r }))}
			onAct={(a) => act([selected.id], a, reasonOf(selected))}
			onReopen={() => reopen(selected)}
			refs={{ approve: approveRef, hide: hideRef, pin: pinRef }}
			heading
		/>
	) : null;

	return (
		<Page width="wide" className="adm">
			<PageHeader
				title={m.common_route_admin_moderation()}
				description={lead}
				actions={
					<Button
						ref={undoRef}
						iconStart="undo"
						disabled={!history.length}
						onClick={undo}
					>
						{m.admin_mod_undo()}
					</Button>
				}
			/>
			<div className="adm-host">
				<div className="adm-toolbar">
					<div className="adm-toolbar__tabs">
						<Tabs
							aria-label={m.admin_mod_tabs()}
							value={tab}
							onValueChange={(next) => {
								setTab(next as "open" | "done");
								setChecked(new Set());
							}}
							items={[
								{
									value: "open",
									label: m.admin_mod_tab_open(),
									count: openItems.length,
								},
								{
									value: "done",
									label: m.admin_mod_tab_done(),
									count: items.length - openItems.length,
								},
							]}
						/>
					</div>
					<div className="adm-toolbar__filters">
						<Segmented
							size="sm"
							aria-label={m.admin_mod_kind_filter()}
							value={kind}
							onValueChange={(next) => {
								setKind(next as "all" | ModerationKind);
								setChecked(new Set());
							}}
							options={(["all", "news", "source", "repo"] as const).map(
								(k) => ({
									value: k,
									label: kindFilterLabel[k](),
								}),
							)}
						/>
					</div>
				</div>
				<div className="adm-keys">
					<p className="adm-keys__line">
						<span className="adm-keys__scope">{m.admin_mod_keys_scope()}</span>
						<KeyItem keys={["J", "K"]} label={m.admin_mod_keys_move()} />
						<KeyItem keys={["A"]} label={m.admin_mod_keys_approve()} />
						<KeyItem keys={["H"]} label={m.admin_mod_keys_hide()} />
						<KeyItem keys={["P"]} label={m.admin_mod_keys_pin()} />
						<KeyItem keys={["X"]} label={m.admin_mod_keys_select()} />
						<KeyItem keys={["U"]} label={m.admin_mod_keys_undo()} />
					</p>
				</div>
				<div className="adm-tabpanel">
					<div>
						{bulkItems.length ? (
							<section className="adm-bulk" aria-label={m.admin_bulk_label()}>
								<span className="adm-bulk__count" aria-live="polite">
									{m.admin_bulk_selected({ n: bulkItems.length })}
								</span>
								<div className="adm-bulk__actions">
									<Button
										size="sm"
										iconStart="check"
										disabled={!bulkOpen.length}
										onClick={() =>
											act(
												bulkOpen.map((i) => i.id),
												"approve",
											)
										}
									>
										{m.admin_mod_bulk_approve({ n: bulkOpen.length })}
									</Button>
									<Button
										size="sm"
										iconStart="eye-off"
										disabled={!bulkOpen.length}
										onClick={() =>
											act(
												bulkOpen.map((i) => i.id),
												"hide",
											)
										}
									>
										{m.admin_mod_bulk_hide({ n: bulkOpen.length })}
									</Button>
									<Button
										size="sm"
										iconStart="pin"
										disabled={!bulkPinnable.length}
										onClick={() =>
											act(
												bulkPinnable.map((i) => i.id),
												"pin",
											)
										}
									>
										{m.admin_mod_bulk_pin({ n: bulkPinnable.length })}
									</Button>
									<Button
										size="sm"
										variant="ghost"
										onClick={() => setChecked(new Set())}
									>
										{m.admin_bulk_clear()}
									</Button>
								</div>
							</section>
						) : null}
					</div>
					<div className="adm-split">
						<div className="adm-q-wrap">
							{visible.length ? (
								<ul className="adm-q" aria-label={m.admin_mod_list_label()}>
									{visible.map((item) => {
										const isSelected = item.id === selected?.id;
										return (
											<li
												key={item.id}
												className={cn(
													"adm-q__item",
													isSelected && "is-selected",
												)}
												data-id={item.id}
											>
												<HitCheckbox
													aria-label={m.admin_mod_select({ title: item.title })}
													checked={checked.has(item.id)}
													onCheckedChange={() => toggleCheck(item.id)}
												/>
												<button
													type="button"
													className="adm-q__main"
													aria-current={isSelected ? "true" : undefined}
													onClick={() => {
														setSelectedId(item.id);
														if (!split) setSheetOpen(true);
													}}
												>
													<span className="adm-q__title" lang={item.lang}>
														{item.title}
													</span>
													<span className="adm-q__meta">
														<Icon name={kindIcon[item.kind]} size={14} />
														<span>{kindLabel[item.kind]()} ·</span>
														<Origin kind={item.sourceKind} name={item.origin} />
														<LangBadge lang={item.lang} />
													</span>
													<span className="adm-q__foot">
														<ReasonOrState item={item} />
														<time
															className="t-caption"
															dateTime={item.flaggedAt}
														>
															{relative(
																item.state === "open"
																	? item.flaggedAt
																	: (item.resolvedAt ?? item.flaggedAt),
																{ now },
															)}
														</time>
													</span>
												</button>
											</li>
										);
									})}
								</ul>
							) : (
								<div className="card">
									{tab === "done" ? (
										<EmptyCard
											icon="history"
											title={m.admin_mod_done_empty_title()}
											text={m.admin_mod_done_empty_text()}
										/>
									) : (
										<EmptyCard
											icon="inbox"
											title={m.admin_mod_empty_title()}
											text={m.admin_mod_empty_text()}
										/>
									)}
								</div>
							)}
						</div>
						<aside
							className="card adm-preview-pane"
							aria-labelledby="adm-preview-title"
						>
							{preview ?? (
								<>
									<h2 className="sr-only" id="adm-preview-title">
										{m.admin_mod_preview_empty()}
									</h2>
									<EmptyCard
										icon="eye"
										title={m.admin_mod_preview_empty()}
										text={m.admin_mod_preview_empty_text()}
									/>
								</>
							)}
						</aside>
					</div>
				</div>
			</div>
			{!split && selected ? (
				<Sheet
					open={sheetOpen}
					onOpenChange={setSheetOpen}
					title={<span lang={selected.lang}>{selected.title}</span>}
				>
					<Preview
						item={selected}
						now={now}
						reason={reasonOf(selected)}
						onReason={(r) =>
							setReasons((all) => ({ ...all, [selected.id]: r }))
						}
						onAct={(a) => {
							setSheetOpen(false);
							act([selected.id], a, reasonOf(selected));
						}}
						onReopen={() => {
							setSheetOpen(false);
							reopen(selected);
						}}
						heading={false}
					/>
				</Sheet>
			) : null}
		</Page>
	);
}

function KeyItem({ keys, label }: { keys: string[]; label: string }) {
	return (
		<span className="adm-keys__item">
			{keys.map((key) => (
				<Kbd key={key}>{key}</Kbd>
			))}
			{label}
		</span>
	);
}

const byFlagged = (a: ModerationItemView, b: ModerationItemView) =>
	a.flaggedAt < b.flaggedAt ? -1 : 1;
const byResolved = (a: ModerationItemView, b: ModerationItemView) =>
	(b.resolvedAt ?? "") < (a.resolvedAt ?? "") ? -1 : 1;
