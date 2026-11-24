import { useState } from "react";
import { AppLink } from "#/app/app-link";
import { useNow } from "#/app/clock";
import { Icon } from "#/components/icon/icon";
import type { IconName } from "#/components/icon/icon-names";
import { Button, IconButton } from "#/components/ui/actions";
import { Card } from "#/components/ui/display/card";
import { Tabs } from "#/components/ui/inputs/tabs";
import { EmptyState } from "#/components/ui/states/empty-state";
import { ButtonLink } from "#/features/landing/button-link";
import { m } from "#/i18n/paraglide/messages.js";
import { date, relative } from "#/lib/format";
import { AccountPage } from "./account-page";
import type {
	NotificationItem,
	NotificationsView,
	NotificationType,
} from "./model";
import { plural } from "./plural";

export const typeIcon: Record<NotificationType, IconName> = {
	rank: "trending-up",
	release: "package",
	digest: "book-open",
	key: "key",
	security: "shield",
	system: "info",
};

export const typeLabel: Record<NotificationType, () => string> = {
	rank: m.account_notif_type_rank,
	release: m.account_notif_type_release,
	digest: m.account_notif_type_digest,
	key: m.account_notif_type_key,
	security: m.account_notif_type_security,
	system: m.account_notif_type_system,
};

/** The unread count in the page's lead line. */
export function notificationsLead(unread: number): string {
	return unread === 0
		? m.account_notif_lead_none()
		: plural(unread, m.account_notif_lead_one, m.account_notif_lead_other);
}

const dayMs = 86_400_000;
// Vietnam has no daylight saving, so a calendar day is a fixed 24 hours from local midnight.
const offsetMs = 7 * 3_600_000;
const dayNumber = (value: Date | string) =>
	Math.floor((new Date(value).getTime() + offsetMs) / dayMs);

type Group = { key: number; label: string; items: NotificationItem[] };

function groupByDay(items: NotificationItem[], now: Date): Group[] {
	const today = dayNumber(now);
	const groups: Group[] = [];
	for (const item of items) {
		const key = dayNumber(item.at);
		let group = groups.at(-1);
		if (!group || group.key !== key) {
			group = {
				key,
				label:
					key === today
						? m.account_notif_today()
						: key === today - 1
							? m.account_notif_yesterday()
							: date(item.at, "long"),
				items: [],
			};
			groups.push(group);
		}
		group.items.push(item);
	}
	return groups;
}

function Row({
	item,
	now,
	onMarkRead,
}: {
	item: NotificationItem;
	now: Date;
	onMarkRead?: (id: string) => void;
}) {
	return (
		<li className={`acc-nrow${item.read ? "" : " is-unread"}`}>
			<AppLink href={item.href} className="acc-nrow__link">
				<span className="acc-cat__icon acc-nrow__icon" aria-hidden="true">
					<Icon name={typeIcon[item.type]} size={16} />
				</span>
				<span className="acc-nrow__main">
					<span className="acc-nrow__title">
						{item.title}
						{item.read ? null : (
							<span className="sr-only"> ({m.account_notif_unread_sr()})</span>
						)}
					</span>
					<span className="acc-nrow__body">{item.body}</span>
					<span className="acc-nrow__meta">
						{typeLabel[item.type]()} ·{" "}
						<time
							dateTime={item.at}
							title={date(item.at, "datetime")}
							suppressHydrationWarning
						>
							{relative(item.at, { now })}
						</time>
					</span>
				</span>
				{item.read ? null : (
					<span className="acc-nrow__dot" aria-hidden="true" />
				)}
			</AppLink>
			{item.read ? null : (
				<IconButton
					icon="check"
					size="sm"
					className="acc-nrow__mark acc-touch"
					label={m.account_notif_mark_one({ title: item.title })}
					disabled={!onMarkRead}
					onClick={() => onMarkRead?.(item.id)}
				/>
			)}
		</li>
	);
}

/**
 * The notifications list: an Unread and an All tab, the items grouped by day, and a mark-as-read
 * control on each unread row. Reading is the caller's: `onMarkRead` is where it is stored.
 */
export function NotificationsList({
	items,
	onMarkRead,
}: {
	items: NotificationItem[];
	onMarkRead?: (id: string) => void;
}) {
	const now = useNow();
	const [tab, setTab] = useState<"unread" | "all">("unread");
	const unread = items.filter((item) => !item.read);
	const shown = tab === "unread" ? unread : items;
	return (
		<div className="acc-stack acc-gap-5">
			<Tabs
				aria-label={m.account_notif_tabs()}
				value={tab}
				onValueChange={(value) => setTab(value as "unread" | "all")}
				items={[
					{
						value: "unread",
						label: m.account_notif_unread(),
						count: unread.length,
					},
					{ value: "all", label: m.account_notif_all(), count: items.length },
				]}
			/>
			<div className="acc-npanel" role="tabpanel">
				{items.length === 0 ? (
					<Card>
						<EmptyState
							icon="bell"
							headingLevel="h2"
							title={m.account_notif_empty_title()}
							text={m.account_notif_empty_text()}
							actions={
								<ButtonLink
									href="/account/preferences"
									iconStart="sliders"
									variant="secondary"
								>
									{m.account_notif_settings()}
								</ButtonLink>
							}
						/>
					</Card>
				) : shown.length === 0 ? (
					<Card>
						<EmptyState
							icon="check-circle"
							headingLevel="h2"
							title={m.account_notif_caught_up()}
							text={m.account_notif_caught_up_text()}
							actions={
								<Button variant="secondary" onClick={() => setTab("all")}>
									{m.account_notif_show_all()}
								</Button>
							}
						/>
					</Card>
				) : (
					groupByDay(shown, now).map((group) => (
						<section
							key={group.key}
							className="acc-ngroup"
							aria-label={group.label}
						>
							<h2 className="acc-ngroup__title">{group.label}</h2>
							<Card as="ul" className="acc-nlist" role="list">
								{group.items.map((item) => (
									<Row
										key={item.id}
										item={item}
										now={now}
										onMarkRead={onMarkRead}
									/>
								))}
							</Card>
						</section>
					))
				)}
			</div>
		</div>
	);
}

/** The notifications screen: the page header with its two actions, then the list. */
export function NotificationsPage({
	view,
	onMarkRead,
	onMarkAllRead,
}: {
	view: NotificationsView;
	/** Without a handler the write controls stay in the frame, disabled. */
	onMarkRead?: (id: string) => void;
	onMarkAllRead?: () => void;
}) {
	const unread = view.items.filter((item) => !item.read).length;
	return (
		<AccountPage
			current="notifications"
			unread={unread}
			title={m.common_route_notifications()}
			lead={notificationsLead(unread)}
			actions={
				<>
					<ButtonLink
						href="/account/preferences"
						variant="ghost"
						iconStart="sliders"
					>
						{m.account_notif_settings()}
					</ButtonLink>
					<Button
						iconStart="check"
						disabled={unread === 0 || !onMarkAllRead}
						onClick={onMarkAllRead}
					>
						{m.account_notif_mark_all()}
					</Button>
				</>
			}
		>
			<NotificationsList items={view.items} onMarkRead={onMarkRead} />
		</AccountPage>
	);
}
