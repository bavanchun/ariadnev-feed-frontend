import { useRef, useState } from "react";
import { useNow } from "#/app/clock";
import { AreaChart, Meter } from "#/components/charts";
import { Icon } from "#/components/icon/icon";
import { Button, IconButton } from "#/components/ui/actions";
import { Badge } from "#/components/ui/display/badge";
import { Card } from "#/components/ui/display/card";
import { CodeBlock } from "#/components/ui/display/code-block";
import { CopyButton } from "#/components/ui/feedback/copy";
import { useConfirm } from "#/components/ui/overlays/confirm";
import { Menu } from "#/components/ui/overlays/menu";
import { EmptyState } from "#/components/ui/states/empty-state";
import { m } from "#/i18n/paraglide/messages.js";
import { date, number, relative } from "#/lib/format";
import { AccPanel } from "./acc-panel";
import { AccountPage } from "./account-page";
import { WithConfirm } from "./collection-delete";
import {
	CreateKeyDialog,
	type KeyDraft,
	RevealKeyDialog,
	RevokeKeyDialog,
} from "./keys-dialogs";
import type { ApiKey, ApiKeysView } from "./model";
import { plural } from "./plural";
import { SizedSelect } from "./sized-select";

const dayMs = 86_400_000;
const exampleCode =
	'curl -H "Authorization: Bearer avf_…" \\\n  "https://feed.ariadnev.com/v1/rankings?period=week&limit=5"';

/** The write handlers of the keys; the secret of a new or rotated key comes back to be shown once. */
export type KeysHandlers = {
	onCreate?: (draft: KeyDraft) => Promise<{ secret: string }>;
	onRotate?: (id: string) => Promise<{ secret: string }>;
	onRevoke?: (id: string) => void;
};

function expiryText(expiresAt: string | null, now: Date): string {
	if (!expiresAt) return m.account_keys_never();
	const left = Math.ceil((Date.parse(expiresAt) - now.getTime()) / dayMs);
	const when = date(expiresAt, "medium");
	return left <= 14
		? m.account_keys_expires_soon({ date: when, n: number(Math.max(0, left)) })
		: when;
}

function KeyRow({
	apiKey,
	now,
	onUsage,
	onRotate,
	onRevoke,
}: {
	apiKey: ApiKey;
	now: Date;
	onUsage: () => void;
	onRotate?: () => void;
	onRevoke?: () => void;
}) {
	const nearLimit =
		apiKey.limitPerDay > 0 && apiKey.used24h / apiKey.limitPerDay >= 0.9;
	const label = m.account_keys_menu({ name: apiKey.name });
	return (
		<li className="acc-key">
			<div className="acc-key__id">
				<h3 className="acc-key__name">{apiKey.name}</h3>
				<code className="acc-key__mask">{apiKey.masked}</code>
				<div className="acc-cluster acc-key__scopes">
					{apiKey.scopes.map((scope) => (
						<Badge key={scope}>{scope}</Badge>
					))}
				</div>
			</div>
			<dl className="acc-kv acc-key__meta">
				<div>
					<dt>{m.account_keys_created()}</dt>
					<dd>{date(apiKey.createdAt, "medium")}</dd>
				</div>
				<div>
					<dt>{m.account_keys_last_used()}</dt>
					<dd suppressHydrationWarning>
						{apiKey.lastUsedAt
							? relative(apiKey.lastUsedAt, { now })
							: m.account_keys_never_used()}
					</dd>
				</div>
				<div>
					<dt>{m.account_keys_expires()}</dt>
					<dd suppressHydrationWarning>{expiryText(apiKey.expiresAt, now)}</dd>
				</div>
			</dl>
			<div className="acc-key__usage">
				<Meter
					value={apiKey.used24h}
					max={apiKey.limitPerDay}
					label={m.account_keys_today()}
				/>
				{nearLimit ? (
					<span className="t-caption t-neg">{m.account_keys_near_limit()}</span>
				) : null}
			</div>
			<div className="acc-key__actions">
				<Button size="sm" iconStart="chart" onClick={onUsage}>
					{m.account_keys_usage()}
				</Button>
				<Menu
					label={label}
					align="end"
					items={[
						{
							label: m.account_keys_rotate(),
							icon: "refresh",
							disabled: !onRotate,
							onSelect: onRotate,
						},
						{ kind: "separator" },
						{
							label: m.account_keys_revoke(),
							icon: "ban",
							tone: "danger",
							disabled: !onRevoke,
							onSelect: onRevoke,
						},
					]}
					trigger={
						<IconButton
							icon="more"
							size="sm"
							className="acc-touch"
							label={label}
						/>
					}
				/>
			</div>
		</li>
	);
}

function UsagePanel({
	keys,
	selected,
	onSelect,
	now,
}: {
	keys: ApiKey[];
	selected: ApiKey;
	onSelect: (id: string) => void;
	now: Date;
}) {
	const peak = Math.max(0, ...selected.usage30d);
	const hot = selected.usage30d.filter(
		(value) => value >= selected.limitPerDay * 0.8,
	).length;
	const labels = Array.from({ length: 30 }, (_, index) =>
		date(now.getTime() - (29 - index) * dayMs, "day"),
	);
	return (
		<AccPanel
			id="usage"
			title={m.account_keys_usage_title()}
			desc={m.account_keys_usage_desc()}
			actions={
				<div className="acc-toolbar__item">
					<span className="acc-toolbar__label" aria-hidden="true">
						{m.account_keys_usage_for()}
					</span>
					<SizedSelect
						aria-label={m.account_keys_usage_for()}
						value={selected.id}
						onValueChange={onSelect}
						options={keys.map((key) => ({ value: key.id, label: key.name }))}
					/>
				</div>
			}
		>
			<div className="acc-stack acc-gap-5">
				<dl className="acc-kv acc-kv--stats">
					<div>
						<dt>{m.account_keys_limit_day()}</dt>
						<dd className="t-num">{number(selected.limitPerDay)}</dd>
					</div>
					<div>
						<dt>{m.account_keys_peak()}</dt>
						<dd className="t-num">{number(peak)}</dd>
					</div>
					<div>
						<dt>{m.account_keys_hot_days()}</dt>
						<dd className={hot ? "t-num t-warn" : "t-num"}>{number(hot)}</dd>
					</div>
				</dl>
				<AreaChart
					series={[
						{
							name: m.account_keys_calls(),
							values: selected.usage30d,
							colour: 1,
						},
						{
							name: m.account_keys_limit(),
							values: selected.usage30d.map(() => selected.limitPerDay),
							colour: 0,
							dash: true,
						},
					]}
					xLabels={labels}
					height={240}
					fill={false}
					title={m.account_keys_chart_title({ name: selected.name })}
					formatValue={(value) => number(value)}
				/>
				<p className="t-caption">{m.account_keys_reset_note()}</p>
			</div>
		</AccPanel>
	);
}

function KeysBody({
	view,
	unread,
	...handlers
}: { view: ApiKeysView; unread?: number } & KeysHandlers) {
	const now = useNow();
	const confirm = useConfirm();
	const [creating, setCreating] = useState(false);
	const [revoking, setRevoking] = useState<ApiKey | null>(null);
	const [reveal, setReveal] = useState<{
		secret: string;
		name: string;
		rotated: boolean;
	} | null>(null);
	const [chosen, setChosen] = useState<string | null>(null);
	const usage = useRef<HTMLDivElement>(null);
	const active = view.keys.filter((key) => key.status === "active");
	const revoked = view.keys.filter((key) => key.status !== "active");
	const selected = active.find((key) => key.id === chosen) ?? active[0];

	const rotate = async (key: ApiKey) => {
		const accepted = await confirm({
			title: m.account_keys_rotate_title({ name: key.name }),
			message: m.account_keys_rotate_text(),
			confirmLabel: m.account_keys_rotate_action(),
			tone: "danger",
		});
		if (!accepted || !handlers.onRotate) return;
		const { secret } = await handlers.onRotate(key.id);
		setReveal({ secret, name: key.name, rotated: true });
	};
	return (
		<AccountPage
			current="account-keys"
			unread={unread}
			title={m.common_route_account_keys()}
			lead={m.account_keys_lead()}
			actions={
				<Button
					variant="primary"
					iconStart="plus"
					disabled={!handlers.onCreate}
					onClick={() => setCreating(true)}
				>
					{m.account_keys_create()}
				</Button>
			}
		>
			<div className="acc-stack acc-panels">
				{active.length === 0 ? (
					<Card>
						<EmptyState
							icon="key"
							headingLevel="h2"
							title={m.account_keys_empty_title()}
							text={m.account_keys_empty_text()}
							actions={
								<Button
									variant="primary"
									iconStart="plus"
									disabled={!handlers.onCreate}
									onClick={() => setCreating(true)}
								>
									{m.account_keys_create()}
								</Button>
							}
						/>
					</Card>
				) : (
					<>
						<AccPanel
							id="keys"
							title={m.account_keys_active_title()}
							desc={plural(
								active.length,
								m.account_keys_active_count_one,
								m.account_keys_active_count_other,
							)}
						>
							<ul className="acc-keys">
								{active.map((key) => (
									<KeyRow
										key={key.id}
										apiKey={key}
										now={now}
										onUsage={() => {
											setChosen(key.id);
											usage.current?.scrollIntoView({ block: "start" });
										}}
										onRotate={handlers.onRotate && (() => rotate(key))}
										onRevoke={handlers.onRevoke && (() => setRevoking(key))}
									/>
								))}
							</ul>
						</AccPanel>
						{selected ? (
							<div ref={usage}>
								<UsagePanel
									keys={active}
									selected={selected}
									onSelect={setChosen}
									now={now}
								/>
							</div>
						) : null}
					</>
				)}
				<AccPanel
					id="example"
					title={m.account_keys_example_title()}
					desc={m.account_keys_example_desc()}
				>
					<CodeBlock
						code={exampleCode}
						label={m.account_keys_example_title()}
						actions={<CopyButton text={exampleCode} />}
					/>
				</AccPanel>
				{revoked.length ? (
					<details className="acc-details acc-revoked">
						<summary>
							{plural(
								revoked.length,
								m.account_keys_revoked_n_one,
								m.account_keys_revoked_n_other,
							)}
						</summary>
						<ul className="list list--divided">
							{revoked.map((key) => (
								<li key={key.id}>
									<div className="list-row">
										<span className="t-muted">
											<Icon name="ban" size={16} />
										</span>
										<div className="list-row__main">
											<span className="list-row__title">{key.name}</span>
											<code className="acc-key__mask t-muted">
												{key.masked}
											</code>
										</div>
										<span className="list-row__end t-sm">
											{m.account_keys_revoked_on({
												date: date(
													key.revokedAt ?? key.lastUsedAt ?? key.createdAt,
													"medium",
												),
											})}
										</span>
									</div>
								</li>
							))}
						</ul>
					</details>
				) : null}
			</div>
			<CreateKeyDialog
				open={creating}
				onOpenChange={setCreating}
				scopes={view.scopes}
				takenNames={active.map((key) => key.name)}
				onSubmit={
					handlers.onCreate &&
					(async (draft) => {
						const { secret } = (await handlers.onCreate?.(draft)) ?? {
							secret: "",
						};
						setCreating(false);
						setReveal({ secret, name: draft.name, rotated: false });
					})
				}
			/>
			<RevealKeyDialog
				secret={reveal?.secret ?? null}
				name={reveal?.name ?? ""}
				rotated={reveal?.rotated ?? false}
				onDone={() => setReveal(null)}
			/>
			<RevokeKeyDialog
				target={revoking}
				onCancel={() => setRevoking(null)}
				onConfirm={(key) => {
					handlers.onRevoke?.(key.id);
					setRevoking(null);
				}}
			/>
		</AccountPage>
	);
}

/**
 * The API keys screen: the active keys with their scopes, expiry and daily quota, the usage of
 * one key over thirty days, an example call and the revoked keys. A new or rotated key's secret is
 * shown once. Writing is the caller's; without a handler the control stays, disabled.
 */
export function KeysPage(
	props: { view: ApiKeysView; unread?: number } & KeysHandlers,
) {
	return (
		<WithConfirm>
			<KeysBody {...props} />
		</WithConfirm>
	);
}
