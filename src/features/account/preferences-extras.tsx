import { useEffect, useRef, useState } from "react";
import { Icon } from "#/components/icon/icon";
import { Button, Chip } from "#/components/ui/actions";
import { Table, Td, Th } from "#/components/ui/display/table";
import { Checkbox } from "#/components/ui/inputs/checkbox";
import { Field } from "#/components/ui/inputs/field";
import { Select } from "#/components/ui/inputs/select";
import { Switch } from "#/components/ui/inputs/switch";
import { m } from "#/i18n/paraglide/messages.js";
import { number } from "#/lib/format";
import { AccPanel } from "./acc-panel";
import type {
	FeedFilterGroup,
	NotificationType,
	PreferencesExtrasView,
} from "./model";
import { typeIcon } from "./notifications-view";

/** What each filter value is called, by group. */
const topicLabel: Record<string, () => string> = {
	ai: m.account_prefs_topic_ai,
	dotnet: m.account_prefs_topic_dotnet,
	frontend: m.account_prefs_topic_frontend,
	database: m.account_prefs_topic_database,
	tooling: m.account_prefs_topic_tooling,
	infra: m.account_prefs_topic_infra,
	security: m.account_prefs_topic_security,
};
const languageLabel: Record<string, () => string> = {
	vi: m.account_prefs_article_lang_vi,
	en: m.account_prefs_article_lang_en,
};
const sourceLabel: Record<string, () => string> = {
	hn: m.account_prefs_src_hn,
	rss: m.account_prefs_src_rss,
	release: m.account_prefs_src_release,
	devto: m.account_prefs_src_devto,
};

const feedGroups: {
	key: FeedFilterGroup;
	legend: () => string;
	labels: Record<string, () => string>;
}[] = [
	{ key: "topics", legend: m.account_prefs_topics, labels: topicLabel },
	{
		key: "languages",
		legend: m.account_prefs_languages,
		labels: languageLabel,
	},
	{ key: "sources", legend: m.account_prefs_sources, labels: sourceLabel },
];

const categoryName: Record<NotificationType, () => string> = {
	rank: m.account_cat_rank,
	release: m.account_cat_release,
	digest: m.account_cat_digest,
	key: m.account_cat_key,
	security: m.account_cat_security,
	system: m.account_cat_system,
};
const categoryHelp: Record<NotificationType, () => string> = {
	rank: m.account_cat_rank_help,
	release: m.account_cat_release_help,
	digest: m.account_cat_digest_help,
	key: m.account_cat_key_help,
	security: m.account_cat_security_help,
	system: m.account_cat_system_help,
};
const categoryOrder: NotificationType[] = [
	"rank",
	"release",
	"digest",
	"key",
	"security",
	"system",
];

export type PreferencesExtrasHandlers = {
	onFeedChange: (group: FeedFilterGroup, values: string[]) => void;
	onFeedClear: () => void;
	onDigestChange: (
		patch: Partial<
			Pick<PreferencesExtrasView["digest"], "enabled" | "time" | "zone">
		>,
	) => void;
	onCategoryChange: (
		type: NotificationType,
		channel: "app" | "email",
		on: boolean,
	) => void;
};

/**
 * "Saved" said politely after a change, then faded: the choices here are kept at once, so there
 * is no Save button, and this is how a change is confirmed.
 */
function useSavedStatus() {
	const [on, setOn] = useState(false);
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
	useEffect(() => () => clearTimeout(timer.current), []);
	const flash = () => {
		clearTimeout(timer.current);
		setOn(true);
		timer.current = setTimeout(() => setOn(false), 2200);
	};
	const status = (
		<span
			className={on ? "acc-status t-sm is-on" : "acc-status t-sm"}
			role="status"
		>
			{on ? (
				<>
					<Icon name="check" size={14} />
					<span>{m.account_prefs_saved_now()}</span>
				</>
			) : null}
		</span>
	);
	return { flash, status };
}

function FeedPanel({
	view,
	handlers,
}: {
	view: PreferencesExtrasView["feed"];
	handlers: PreferencesExtrasHandlers;
}) {
	const { flash, status } = useSavedStatus();
	return (
		<AccPanel
			id="feed"
			title={m.account_prefs_feed_title()}
			desc={m.account_prefs_feed_desc()}
			actions={
				<>
					{status}
					<Button
						variant="ghost"
						size="sm"
						onClick={() => {
							handlers.onFeedClear();
							flash();
						}}
					>
						{m.account_prefs_clear()}
					</Button>
				</>
			}
		>
			<div className="acc-stack acc-gap-5">
				{feedGroups.map((group) => {
					const selected = view[group.key];
					const count = selected.filter(
						(value) => value in group.labels,
					).length;
					return (
						<fieldset key={group.key} className="acc-fieldset">
							<legend>
								{group.legend()}{" "}
								<span className="t-caption">
									{count
										? m.account_prefs_n_selected({ n: number(count) })
										: m.account_prefs_all()}
								</span>
							</legend>
							<div className="acc-cluster">
								{Object.entries(group.labels).map(([value, label]) => (
									<Chip
										key={value}
										label={label()}
										pressed={selected.includes(value)}
										onPressedChange={(on) => {
											handlers.onFeedChange(
												group.key,
												on
													? [...selected, value]
													: selected.filter((item) => item !== value),
											);
											flash();
										}}
									/>
								))}
							</div>
						</fieldset>
					);
				})}
			</div>
		</AccPanel>
	);
}

function DigestPanel({
	view,
	handlers,
}: {
	view: PreferencesExtrasView["digest"];
	handlers: PreferencesExtrasHandlers;
}) {
	const { flash, status } = useSavedStatus();
	const change = (
		patch: Parameters<PreferencesExtrasHandlers["onDigestChange"]>[0],
	) => {
		handlers.onDigestChange(patch);
		flash();
	};
	return (
		<AccPanel
			id="digest"
			title={m.account_prefs_digest_title()}
			desc={m.account_prefs_digest_desc()}
			actions={status}
		>
			<div className="acc-stack acc-gap-4">
				<Switch
					label={m.account_prefs_digest_on()}
					help={m.account_prefs_digest_to({ email: view.email })}
					checked={view.enabled}
					onCheckedChange={(enabled) => change({ enabled })}
				/>
				{view.enabled ? (
					<>
						<div className="acc-form-grid acc-digest-grid">
							<Field label={m.account_prefs_digest_time()}>
								<Select
									value={view.time}
									options={view.times.map((time) => ({
										value: time,
										label: time,
									}))}
									onValueChange={(time) => change({ time })}
								/>
							</Field>
							<Field
								label={m.account_prefs_digest_tz()}
								hint={m.account_prefs_digest_tz_help()}
							>
								<Select
									value={view.zone}
									options={view.zones.map((zone) => ({
										value: zone.id,
										label: `${zone.id} (${zone.offset})`,
									}))}
									onValueChange={(zone) => change({ zone })}
								/>
							</Field>
						</div>
						<p className="acc-next t-sm">
							<Icon name="clock" size={14} />
							<span>{m.account_prefs_digest_next({ when: view.next })}</span>
						</p>
					</>
				) : (
					<p className="t-sm t-muted">{m.account_prefs_digest_off()}</p>
				)}
			</div>
		</AccPanel>
	);
}

function CategoriesPanel({
	view,
	handlers,
}: {
	view: PreferencesExtrasView["categories"];
	handlers: PreferencesExtrasHandlers;
}) {
	const { flash, status } = useSavedStatus();
	const channels = [
		{ id: "app", label: m.account_prefs_in_app },
		{ id: "email", label: m.account_prefs_by_email },
	] as const;
	return (
		<AccPanel
			id="notifications"
			title={m.account_prefs_cats_title()}
			desc={m.account_prefs_cats_desc()}
			actions={status}
		>
			<div className="acc-stack acc-gap-3">
				<Table
					caption={m.account_prefs_cats_title()}
					compact
					className="acc-cats-wrap"
				>
					<thead>
						<tr>
							<Th>{m.account_prefs_cat_col()}</Th>
							{channels.map((channel) => (
								<Th key={channel.id} className="acc-cats__ch">
									{channel.label()}
								</Th>
							))}
						</tr>
					</thead>
					<tbody>
						{categoryOrder.map((type) => (
							<tr key={type}>
								<th scope="row">
									<span className="acc-cat">
										<span className="acc-cat__icon">
											<Icon name={typeIcon[type]} size={14} />
										</span>
										<span className="acc-cat__text">
											<span className="acc-cat__name">
												{categoryName[type]()}
											</span>
											<span className="t-caption">{categoryHelp[type]()}</span>
										</span>
									</span>
								</th>
								{channels.map((channel) => {
									const locked = type === "security" && channel.id === "app";
									return (
										<Td key={channel.id} className="acc-cats__ch">
											<span className="acc-hit">
												<Checkbox
													aria-label={m.account_prefs_cat_channel({
														cat: categoryName[type](),
														channel: channel.label(),
													})}
													checked={locked || view[type][channel.id]}
													disabled={locked}
													onCheckedChange={(on) => {
														handlers.onCategoryChange(type, channel.id, on);
														flash();
													}}
												/>
											</span>
										</Td>
									);
								})}
							</tr>
						))}
					</tbody>
				</Table>
				<p className="t-caption" id="acc-cat-lock">
					{m.account_prefs_security_locked()}
				</p>
			</div>
		</AccPanel>
	);
}

/** The preferences that need the account: the feed's default filters, the email digest and the notification channels. */
export function PreferencesExtras({
	view,
	handlers,
}: {
	view: PreferencesExtrasView;
	handlers: PreferencesExtrasHandlers;
}) {
	return (
		<>
			<FeedPanel view={view.feed} handlers={handlers} />
			<DigestPanel view={view.digest} handlers={handlers} />
			<CategoriesPanel view={view.categories} handlers={handlers} />
		</>
	);
}
