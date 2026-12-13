import { useState } from "react";
import { Page, PageHeader } from "#/app/shell/page-header";
import { AreaChart, BarChart } from "#/components/charts";
import { Icon } from "#/components/icon/icon";
import { Button, IconButton } from "#/components/ui/actions";
import { Progress } from "#/components/ui/display/progress";
import { Table, Td, Th } from "#/components/ui/display/table";
import { Input, Select } from "#/components/ui/inputs";
import { m } from "#/i18n/paraglide/messages.js";
import { compact, date, number, percent } from "#/lib/format";
import {
	AdminPanel,
	count,
	EmptyCard,
	StatusBadge,
	type StatusKind,
	UserChip,
} from "./admin-parts";
import type { ApiKeyView, ApiView } from "./model";

const limitMin = 100;
const limitMax = 100000;

/** What the screen asks for; each is a no-op in the kit. */
export type ApiHandlers = {
	onChangeLimit?: (id: string, limit: number) => void;
	onBlock?: (id: string) => void;
	onUnblock?: (id: string) => void;
};

const statusKind: Record<ApiKeyView["status"], StatusKind> = {
	active: "ok",
	blocked: "blocked",
	revoked: "revoked",
};
const statusLabel = {
	active: m.admin_api_status_active,
	blocked: m.admin_api_status_blocked,
	revoked: m.admin_api_status_revoked,
};

type SortKey = "used" | "hits" | "name";
type Direction = "ascending" | "descending";
const sorts: [SortKey, Direction, () => string][] = [
	["used", "descending", m.admin_api_sort_used_descending],
	["used", "ascending", m.admin_api_sort_used_ascending],
	["hits", "descending", m.admin_api_sort_hits_descending],
	["hits", "ascending", m.admin_api_sort_hits_ascending],
	["name", "ascending", m.admin_api_sort_name_ascending],
	["name", "descending", m.admin_api_sort_name_descending],
];

/** Requests over the daily limit in the last 30 days. */
const keyHits = (k: ApiKeyView) =>
	k.usage30d.reduce((sum, v) => sum + Math.max(0, v - k.limitPerDay), 0);

function UsageCell({
	k,
	editing,
	onEdit,
	onSave,
	onCancel,
}: {
	k: ApiKeyView;
	editing: boolean;
	onEdit: () => void;
	onSave: (limit: number) => void;
	onCancel: () => void;
}) {
	const [draft, setDraft] = useState(String(k.limitPerDay));
	const [invalid, setInvalid] = useState(false);
	const share = k.limitPerDay ? k.used24h / k.limitPerDay : 0;
	const tone = share >= 0.9 ? "neg" : share >= 0.75 ? "warn" : undefined;
	if (editing) {
		const save = () => {
			const v = Number(draft);
			if (!Number.isInteger(v) || v < limitMin || v > limitMax) {
				setInvalid(true);
				return;
			}
			onSave(v);
		};
		return (
			<div className="adm-limit-edit">
				<div className="adm-limit-edit__row">
					<span className="t-num t-sm">{number(k.used24h)} / </span>
					<Input
						size="sm"
						mono
						type="number"
						inputMode="numeric"
						min={limitMin}
						max={limitMax}
						step={100}
						className="adm-limit-input"
						aria-label={m.admin_api_limit_label({ name: k.name })}
						aria-invalid={invalid || undefined}
						value={draft}
						autoFocus
						onChange={(event) => setDraft(event.target.value)}
						onKeyDown={(event) => {
							if (event.key === "Enter") {
								event.preventDefault();
								save();
							} else if (event.key === "Escape") {
								event.preventDefault();
								event.stopPropagation();
								onCancel();
							}
						}}
					/>
					<IconButton
						icon="check"
						size="sm"
						variant="secondary"
						label={m.admin_api_limit_save()}
						onClick={save}
					/>
					<IconButton
						icon="x"
						size="sm"
						label={m.admin_ui_cancel()}
						onClick={onCancel}
					/>
				</div>
				{invalid ? (
					<div className="av-field__error">
						<Icon name="alert-circle" size={14} />
						<span>
							{m.admin_api_limit_error({
								min: number(limitMin),
								max: number(limitMax),
							})}
						</span>
					</div>
				) : null}
			</div>
		);
	}
	return (
		<div className="adm-usage">
			<div className="adm-usage__top">
				<span className="t-num t-sm">
					{m.admin_api_usage_value({
						used: number(k.used24h),
						limit: number(k.limitPerDay),
					})}
				</span>
				<span className={`adm-usage__pct t-num${tone ? ` t-${tone}` : ""}`}>
					{tone ? (
						<Icon
							name={tone === "neg" ? "alert-circle" : "alert-triangle"}
							size={13}
						/>
					) : null}
					{percent(share * 100, { digits: 0 })}
				</span>
				{k.status !== "revoked" ? (
					<IconButton
						icon="edit"
						size="sm"
						label={m.admin_api_limit_edit({ name: k.name })}
						onClick={onEdit}
					/>
				) : null}
			</div>
			<Progress
				value={Math.min(1, share) * 100}
				tone={tone}
				label={m.admin_api_usage_value({
					used: number(k.used24h),
					limit: number(k.limitPerDay),
				})}
			/>
		</div>
	);
}

function KeyName({ k }: { k: ApiKeyView }) {
	return (
		<div className="adm-keycell">
			<span className="t-strong">{k.name}</span>
			<span className="t-mono t-caption">{k.masked}</span>
		</div>
	);
}

function KeyAction({ k, handlers }: { k: ApiKeyView; handlers: ApiHandlers }) {
	if (k.status === "active") {
		return (
			<Button
				size="sm"
				variant="danger-ghost"
				iconStart="ban"
				aria-label={m.admin_api_block_label({ name: k.name })}
				onClick={() => handlers.onBlock?.(k.id)}
			>
				{m.admin_api_block()}
			</Button>
		);
	}
	if (k.status === "blocked") {
		return (
			<Button
				size="sm"
				iconStart="check-circle"
				aria-label={m.admin_api_unblock_label({ name: k.name })}
				onClick={() => handlers.onUnblock?.(k.id)}
			>
				{m.admin_api_unblock()}
			</Button>
		);
	}
	return (
		<span className="t-caption adm-nowrap">{m.admin_api_revoked_note()}</span>
	);
}

function HitsCell({ k }: { k: ApiKeyView }) {
	const n = keyHits(k);
	return n ? (
		<span className="t-num">{number(n)}</span>
	) : (
		<span className="t-muted t-num">0</span>
	);
}

/** Usage across all keys, the busiest endpoints and each key's share of its daily limit. */
export function ApiScreen({
	view,
	...handlers
}: { view: ApiView } & ApiHandlers) {
	const [sort, setSort] = useState<{ key: SortKey; dir: Direction }>({
		key: "used",
		dir: "descending",
	});
	const [editing, setEditing] = useState<string | null>(null);
	const { keys } = view;
	const active = keys.filter((k) => k.status === "active");
	const used = active.reduce((sum, k) => sum + k.used24h, 0);
	const days = 30;
	const nowMs = new Date(view.now).getTime();
	const xLabels = Array.from({ length: days }, (_, i) =>
		date(new Date(nowMs - (days - 1 - i) * 86400000), "day"),
	);
	const totals = xLabels.map((_, i) =>
		keys.reduce((sum, k) => sum + (k.usage30d[i] ?? 0), 0),
	);
	const hits = xLabels.map((_, i) =>
		keys.reduce(
			(sum, k) => sum + Math.max(0, (k.usage30d[i] ?? 0) - k.limitPerDay),
			0,
		),
	);
	const dir = sort.dir === "ascending" ? 1 : -1;
	const rows = [...keys].sort((a, b) => {
		if (sort.key === "name") return a.name.localeCompare(b.name) * dir;
		if (sort.key === "hits") return (keyHits(a) - keyHits(b)) * dir;
		return (a.used24h / a.limitPerDay - b.used24h / b.limitPerDay) * dir;
	});
	const sortHeader = (
		key: SortKey,
		label: string,
		first: Direction,
		numeric?: boolean,
	) => (
		<Th
			numeric={numeric}
			sort={sort.key === key ? sort.dir : "none"}
			onSort={() =>
				setSort(
					sort.key === key
						? {
								key,
								dir: sort.dir === "ascending" ? "descending" : "ascending",
							}
						: { key, dir: first },
				)
			}
		>
			{label}
		</Th>
	);
	const usage = (k: ApiKeyView) => (
		<UsageCell
			k={k}
			editing={editing === k.id}
			onEdit={() => setEditing(k.id)}
			onCancel={() => setEditing(null)}
			onSave={(limit) => {
				setEditing(null);
				if (limit !== k.limitPerDay) handlers.onChangeLimit?.(k.id, limit);
			}}
		/>
	);

	return (
		<Page width="wide" className="adm">
			<PageHeader
				title={m.common_route_admin_api()}
				description={count(
					active.length,
					(v) => m.admin_api_lead_one({ ...v, calls: number(used) }),
					(v) => m.admin_api_lead_other({ ...v, calls: number(used) }),
				)}
			/>
			<div className="adm-host">
				{keys.length ? (
					<div className="adm-api-charts">
						<AdminPanel
							id="requests"
							title={m.admin_api_requests_title()}
							subtitle={m.admin_api_requests_sub()}
							className="adm-api-charts__wide"
						>
							<AreaChart
								series={[
									{
										name: m.admin_api_requests_series(),
										values: totals,
										colour: 0,
									},
								]}
								xLabels={xLabels}
								height={220}
								yTicks={4}
								title={m.admin_api_requests_title()}
								formatY={(v) => compact(v)}
							/>
						</AdminPanel>
						<AdminPanel
							id="hits"
							title={m.admin_api_hits_title()}
							subtitle={m.admin_api_hits_sub()}
						>
							<BarChart
								orientation="vertical"
								height={220}
								title={m.admin_api_hits_title()}
								data={hits.map((value, i) => ({
									label: xLabels[i] ?? "",
									value,
									colour: 0,
								}))}
							/>
						</AdminPanel>
						<AdminPanel
							id="endpoints"
							title={m.admin_api_endpoints_title()}
							subtitle={m.admin_api_endpoints_sub()}
							className="adm-endpoints"
						>
							<BarChart
								title={m.admin_api_endpoints_title()}
								data={view.endpoints.map((e) => ({
									label: e.path,
									value: e.calls24h,
								}))}
							/>
						</AdminPanel>
					</div>
				) : (
					<div className="card">
						<EmptyCard
							icon="key"
							title={m.admin_api_empty_title()}
							text={m.admin_api_empty_text()}
						/>
					</div>
				)}
				<section className="adm-section" aria-labelledby="adm-s-keys">
					<div className="adm-section__head">
						<div className="adm-section__titles">
							<h2 className="t-h4" id="adm-s-keys">
								{m.admin_api_keys_title()}
							</h2>
							<p className="t-sm t-muted">{m.admin_api_keys_sub()}</p>
						</div>
						<span className="adm-sort-host adm-narrow-only">
							<Select
								size="sm"
								aria-label={m.admin_api_keys_title()}
								value={`${sort.key}:${sort.dir}`}
								onValueChange={(next) => {
									const [key, d] = next.split(":");
									setSort({ key: key as SortKey, dir: d as Direction });
								}}
								options={sorts.map(([key, d, label]) => ({
									value: `${key}:${d}`,
									label: label(),
								}))}
							/>
						</span>
					</div>
					{keys.length ? (
						<div className="stack adm-keys-stack">
							<div className="adm-wide-only">
								<Table
									caption={m.admin_api_keys_title()}
									className="adm-tbl adm-keys-wrap"
								>
									<thead>
										<tr>
											{sortHeader("name", m.admin_api_col_key(), "ascending")}
											<Th>{m.admin_api_col_owner()}</Th>
											{sortHeader(
												"used",
												m.admin_api_col_usage(),
												"descending",
											)}
											{sortHeader(
												"hits",
												m.admin_api_col_hits(),
												"descending",
												true,
											)}
											<Th>{m.admin_col_status()}</Th>
											<Th shrink>
												<span className="sr-only">{m.admin_col_actions()}</span>
											</Th>
										</tr>
									</thead>
									<tbody>
										{rows.map((k) => (
											<tr key={k.id}>
												<Td>
													<KeyName k={k} />
												</Td>
												<Td>
													{k.owner ? (
														<UserChip actor={k.owner} />
													) : (
														<span className="t-muted">
															{m.admin_audit_system()}
														</span>
													)}
												</Td>
												<Td className="adm-usage-cell">{usage(k)}</Td>
												<Td numeric>
													<HitsCell k={k} />
												</Td>
												<Td>
													<StatusBadge kind={statusKind[k.status]}>
														{statusLabel[k.status]()}
													</StatusBadge>
												</Td>
												<Td shrink>
													<KeyAction k={k} handlers={handlers} />
												</Td>
											</tr>
										))}
									</tbody>
								</Table>
							</div>
							<ul
								className="adm-cards adm-narrow-only"
								aria-label={m.admin_api_keys_title()}
							>
								{rows.map((k) => (
									<li key={k.id} className="adm-card" data-id={k.id}>
										<div className="adm-card__head">
											<div className="adm-card__title">
												<KeyName k={k} />
											</div>
											<div className="adm-card__state">
												<StatusBadge kind={statusKind[k.status]}>
													{statusLabel[k.status]()}
												</StatusBadge>
												<div className="adm-card__action">
													<KeyAction k={k} handlers={handlers} />
												</div>
											</div>
										</div>
										<dl className="adm-card__facts">
											<div>
												<dt>{m.admin_api_col_owner()}</dt>
												<dd>
													{k.owner ? (
														<UserChip actor={k.owner} />
													) : (
														<span className="t-muted">
															{m.admin_audit_system()}
														</span>
													)}
												</dd>
											</div>
											<div>
												<dt>{m.admin_api_col_hits()}</dt>
												<dd>
													<HitsCell k={k} />
												</dd>
											</div>
											<div className="adm-card__wide">
												<dt>{m.admin_api_col_usage()}</dt>
												<dd>{usage(k)}</dd>
											</div>
										</dl>
									</li>
								))}
							</ul>
							<p className="adm-note-line t-caption">
								<Icon name="lock" size={14} />
								<span>{m.admin_api_masked_note()}</span>
							</p>
						</div>
					) : null}
				</section>
			</div>
		</Page>
	);
}
