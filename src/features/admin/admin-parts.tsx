import type { ComponentProps, ReactNode } from "react";
import type { IconName } from "#/components/icon/icon-names";
import { Chip, IconButton } from "#/components/ui/actions";
import { Avatar } from "#/components/ui/display/avatar";
import { Badge, type BadgeTone } from "#/components/ui/display/badge";
import { Card, CardBody, CardHeader } from "#/components/ui/display/card";
import {
	LiveIndicator,
	type LiveStream,
} from "#/components/ui/display/live-indicator";
import { Checkbox, type CheckboxProps, Select } from "#/components/ui/inputs";
import { EmptyState } from "#/components/ui/states/empty-state";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { number } from "#/lib/format";
import type { AdminActor, TopicKey } from "./model";
import "./admin.css";

/** Picks the singular or plural message for a count and gives it the count as `n`. */
export function count(
	n: number,
	one: (input: { n: string }) => string,
	other: (input: { n: string }) => string,
): string {
	return (n === 1 ? one : other)({ n: number(n) });
}

/**
 * The status words of the admin area. Colour carries status only, always with an icon shape and a
 * word: critical (neg), warning (warn), ok (pos) and neutral (no tone).
 */
const statusKinds = {
	ok: { tone: "pos", icon: "check-circle" },
	recovered: { tone: undefined, icon: "history" },
	pending: { tone: undefined, icon: "clock" },
	warn: { tone: "warn", icon: "alert-triangle" },
	fail: { tone: "neg", icon: "alert-circle" },
	blocked: { tone: "neg", icon: "ban" },
	off: { tone: undefined, icon: "minus" },
	revoked: { tone: undefined, icon: "x-circle" },
} as const satisfies Record<
	string,
	{ tone: BadgeTone | undefined; icon: IconName }
>;

export type StatusKind = keyof typeof statusKinds;

export function StatusBadge({
	kind,
	children,
}: {
	kind: StatusKind;
	children: ReactNode;
}) {
	const status = statusKinds[kind];
	return (
		<Badge tone={status.tone} icon={status.icon} className="adm-status">
			{children}
		</Badge>
	);
}

/** A titled card: the unit the admin screens are built from. */
export function AdminPanel({
	id,
	title,
	subtitle,
	end,
	flush,
	className,
	children,
}: {
	id: string;
	title: ReactNode;
	subtitle?: ReactNode;
	end?: ReactNode;
	/** The body has no padding of its own, for a list or a table that reaches the edges. */
	flush?: boolean;
	className?: string;
	children: ReactNode;
}) {
	const titleId = `adm-p-${id}`;
	return (
		<Card
			as="section"
			aria-labelledby={titleId}
			className={cn("adm-panel", className)}
		>
			<CardHeader>
				<div className="adm-panel__titles">
					<h2 className="card__title" id={titleId}>
						{title}
					</h2>
					{subtitle ? <p className="card__subtitle">{subtitle}</p> : null}
				</div>
				{end}
			</CardHeader>
			{flush ? (
				<div className="card__body adm-flush">{children}</div>
			) : (
				<CardBody>{children}</CardBody>
			)}
		</Card>
	);
}

/** A person by avatar and name; the system, which has no person, by a word. */
export function UserChip({
	actor,
	size = "xs",
}: {
	actor: AdminActor | null;
	size?: "xs" | "sm";
}) {
	if (!actor) {
		return (
			<span className="adm-user">
				<span className="t-secondary">{m.admin_audit_system()}</span>
			</span>
		);
	}
	return (
		<span className="adm-user">
			<Avatar name={actor.name} initials={actor.initials} size={size} />
			<span className="t-truncate">{actor.name}</span>
		</span>
	);
}

/** A card with an icon, a title and a sentence, for an empty list inside a panel. */
export function EmptyCard({
	icon,
	title,
	text,
}: {
	icon: IconName;
	title: string;
	text: string;
}) {
	return (
		<div className="adm-empty">
			<EmptyState icon={icon} title={title} text={text} headingLevel="h3" />
		</div>
	);
}

/** The words of an audit action, or the action itself when it has none. */
export function actionLabel(action: string): string {
	return actionLabels[action]?.() ?? action;
}

const actionLabels: Record<string, () => string> = {
	"source.approve": m.admin_act_source_approve,
	"source.reject": m.admin_act_source_reject,
	"source.retry": m.admin_act_source_retry,
	"source.pause": m.admin_act_source_pause,
	"source.create": m.admin_act_source_create,
	"source.update": m.admin_act_source_update,
	"source.delete": m.admin_act_source_delete,
	"source.disable": m.admin_act_source_disable,
	"source.enable": m.admin_act_source_enable,
	"item.hide": m.admin_act_item_hide,
	"item.restore": m.admin_act_item_restore,
	"item.approve": m.admin_act_item_approve,
	"item.pin": m.admin_act_item_pin,
	"repo.flag": m.admin_act_repo_flag,
	"repo.clear": m.admin_act_repo_clear,
	"repo.exclude": m.admin_act_repo_exclude,
	"digest.publish": m.admin_act_digest_publish,
	"digest.edit": m.admin_act_digest_edit,
	"digest.schedule": m.admin_act_digest_schedule,
	"digest.unschedule": m.admin_act_digest_unschedule,
	"user.suspend": m.admin_act_user_suspend,
	"user.unsuspend": m.admin_act_user_unsuspend,
	"role.grant": m.admin_act_role_grant,
	"role.revoke": m.admin_act_role_revoke,
	"admin.access": m.admin_act_admin_access,
	"key.revoke": m.admin_act_key_revoke,
	"key.block": m.admin_act_key_block,
	"key.unblock": m.admin_act_key_unblock,
	"key.limit": m.admin_act_key_limit,
	"settings.update": m.admin_act_settings_update,
	"deadletter.retry": m.admin_act_deadletter_retry,
	"deadletter.discard": m.admin_act_deadletter_discard,
};

export const resultLabel: Record<
	"success" | "denied" | "failure",
	() => string
> = {
	success: m.admin_result_success,
	denied: m.admin_result_denied,
	failure: m.admin_result_failure,
};

const languageName = { vi: m.core_lang_vi, en: m.core_lang_en };

/** A language as its code, with the name for assistive technology. */
export function LangBadge({ lang }: { lang: "vi" | "en" }) {
	return (
		<span
			className="badge badge--outline adm-lang"
			title={languageName[lang]()}
		>
			<span aria-hidden="true">{lang.toUpperCase()}</span>
			<span className="sr-only">{languageName[lang]()}</span>
		</span>
	);
}

export const topicName: Record<TopicKey, () => string> = {
	ai: m.core_topic_ai,
	database: m.core_topic_database,
	dotnet: m.core_topic_dotnet,
	frontend: m.core_topic_frontend,
	infra: m.core_topic_infra,
	security: m.core_topic_security,
	tooling: m.core_topic_tooling,
};

/** Topics are neutral in the admin area: text and a neutral dot, no hue. */
export function TopicChip({ topic }: { topic: TopicKey }) {
	return (
		<Chip
			size="sm"
			color={0}
			label={topicName[topic]()}
			className="adm-topic"
		/>
	);
}

/** The numbered pager of the admin tables: first, last and the pages around the current one. */
export function AdminPager({
	page,
	pages,
	onChange,
	info,
}: {
	page: number;
	pages: number;
	onChange: (page: number) => void;
	info?: string;
}) {
	const numbers: (number | "gap")[] = [];
	for (let p = 1; p <= pages; p++) {
		if (p === 1 || p === pages || Math.abs(p - page) <= 1) numbers.push(p);
		else if (numbers.at(-1) !== "gap") numbers.push("gap");
	}
	return (
		<nav className="pagination" aria-label={m.admin_pager_label()}>
			{info ? <span className="pagination__info">{info}</span> : null}
			<IconButton
				icon="chevron-left"
				size="sm"
				label={m.admin_pager_prev()}
				disabled={page <= 1}
				onClick={() => onChange(page - 1)}
			/>
			{numbers.map((p, i) =>
				p === "gap" ? (
					// biome-ignore lint/suspicious/noArrayIndexKey: a gap has no identity of its own.
					<span key={`gap-${i}`} className="page-gap" aria-hidden="true">
						…
					</span>
				) : (
					<button
						key={p}
						type="button"
						className="page-btn"
						aria-current={p === page ? "page" : undefined}
						aria-label={m.admin_pager_page({ page: p })}
						onClick={() => onChange(p)}
					>
						{number(p)}
					</button>
				),
			)}
			<IconButton
				icon="chevron-right"
				size="sm"
				label={m.admin_pager_next()}
				disabled={page >= pages}
				onClick={() => onChange(page + 1)}
			/>
		</nav>
	);
}

/** A checkbox with no visible text: its label widens the hit area to the touch minimum without growing the box. */
export function HitCheckbox(props: CheckboxProps) {
	return (
		// biome-ignore lint/a11y/noLabelWithoutControl: the Checkbox inside renders the labelled input, which the linter cannot see through a component
		<label className="adm-hit">
			<Checkbox {...props} />
		</label>
	);
}

/** The lead line of a screen, with the live indicator beside it when a real stream is passed in. */
export function AdminLead({
	children,
	live,
}: {
	children: ReactNode;
	live?: LiveStream;
}) {
	if (!live) return children;
	return (
		<span className="adm-lead-row">
			<span>{children}</span>
			<LiveIndicator stream={live} />
		</span>
	);
}

/**
 * A select as wide as its longest option, like the native select the design is drawn with: the
 * labels are laid over each other, unseen, and the widest decides the width.
 */
export function FitSelect({
	labels,
	...props
}: ComponentProps<typeof Select> & { labels: string[] }) {
	return (
		<span className="adm-fit">
			<Select {...props} />
			{labels.map((label) => (
				<span key={label} className="adm-fit__sizer" aria-hidden="true">
					{label}
				</span>
			))}
		</span>
	);
}
