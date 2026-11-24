import { useState } from "react";
import { Page, PageHeader } from "#/app/shell/page-header";
import { Button } from "#/components/ui/actions";
import { Table, Td, Th } from "#/components/ui/display/table";
import { Field, Input, SearchInput, Select } from "#/components/ui/inputs";
import { Dialog } from "#/components/ui/overlays/dialog";
import { Menu } from "#/components/ui/overlays/menu";
import { m } from "#/i18n/paraglide/messages.js";
import { date, number, relative } from "#/lib/format";
import {
	AdminPager,
	actionLabel,
	EmptyCard,
	resultLabel,
	StatusBadge,
	type StatusKind,
	UserChip,
} from "./admin-parts";
import type { AuditDetailView, AuditView } from "./model";

const pageSize = 15;

/** What the screen asks for; each is a no-op in the kit. */
export type AuditHandlers = {
	onExport?: (format: "csv" | "json", ids: string[]) => void;
};

const resultKind: Record<AuditDetailView["result"], StatusKind> = {
	success: "ok",
	denied: "blocked",
	failure: "fail",
};

const norm = (text: string) =>
	text
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.replace(/đ/g, "d")
		.replace(/Đ/g, "D")
		.toLowerCase();

const dayOf = (iso: string) =>
	new Intl.DateTimeFormat("en-CA", {
		timeZone: "Asia/Ho_Chi_Minh",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).format(new Date(iso));

function ResultBadge({ result }: { result: AuditDetailView["result"] }) {
	return (
		<StatusBadge kind={resultKind[result]}>{resultLabel[result]()}</StatusBadge>
	);
}

function Value({ value }: { value: unknown }) {
	if (value === undefined || value === null) {
		return (
			<span className="t-muted">
				<span aria-hidden="true">—</span>
				<span className="sr-only">{m.admin_audit_no_value()}</span>
			</span>
		);
	}
	return (
		<code className="adm-val">
			{typeof value === "string" ? value : JSON.stringify(value)}
		</code>
	);
}

function Diff({ entry }: { entry: AuditDetailView }) {
	const fields = Object.keys({
		...(entry.before ?? {}),
		...(entry.after ?? {}),
	});
	if (!fields.length) {
		return <p className="t-sm t-secondary">{m.admin_audit_no_change()}</p>;
	}
	return (
		<Table caption={m.admin_audit_diff()} compact className="adm-diff-wrap">
			<thead>
				<tr>
					<Th>{m.admin_audit_field()}</Th>
					<Th>{m.admin_audit_before()}</Th>
					<Th>{m.admin_audit_after()}</Th>
				</tr>
			</thead>
			<tbody>
				{fields.map((field) => {
					const before = entry.before?.[field];
					const after = entry.after?.[field];
					const changed = JSON.stringify(before) !== JSON.stringify(after);
					return (
						<tr key={field} className={changed ? "is-changed" : undefined}>
							<th scope="row">
								<span className="t-mono">{field}</span>
								{changed ? (
									<span className="adm-changed">{m.admin_audit_changed()}</span>
								) : null}
							</th>
							<Td>
								<Value value={before} />
							</Td>
							<Td>
								<Value value={after} />
							</Td>
						</tr>
					);
				})}
			</tbody>
		</Table>
	);
}

function Detail({
	entry,
	onClose,
}: {
	entry: AuditDetailView;
	onClose: () => void;
}) {
	return (
		<Dialog
			open
			size="lg"
			onOpenChange={(open) => !open && onClose()}
			title={actionLabel(entry.action)}
			actions={
				<Button variant="secondary" onClick={onClose}>
					{m.ui_overlays_close()}
				</Button>
			}
		>
			<div className="stack adm-detail">
				<dl className="adm-dl adm-dl--2">
					<div>
						<dt>{m.admin_audit_col_time()}</dt>
						<dd>
							<time dateTime={entry.at}>
								{date(entry.at, "long")}, {date(entry.at, "time")}
							</time>
						</dd>
					</div>
					<div>
						<dt>{m.admin_audit_col_actor()}</dt>
						<dd>
							<UserChip actor={entry.actor} />
						</dd>
					</div>
					<div>
						<dt>{m.admin_audit_col_action()}</dt>
						<dd>
							<span className="t-mono">{entry.action}</span>
						</dd>
					</div>
					<div>
						<dt>{m.admin_audit_col_target()}</dt>
						<dd className="t-mono adm-break">{entry.target}</dd>
					</div>
					<div>
						<dt>{m.admin_audit_col_result()}</dt>
						<dd>
							<ResultBadge result={entry.result} />
						</dd>
					</div>
					<div>
						<dt>{m.admin_audit_col_ip()}</dt>
						<dd className="t-mono">{entry.ip}</dd>
					</div>
					<div className="adm-dl__wide">
						<dt>{m.admin_audit_reason()}</dt>
						<dd>
							{entry.reason ?? (
								<span className="t-muted">{m.admin_audit_no_reason()}</span>
							)}
						</dd>
					</div>
					<div className="adm-dl__wide">
						<dt>{m.admin_audit_id()}</dt>
						<dd className="t-mono">{entry.id}</dd>
					</div>
				</dl>
				<section
					className="stack adm-diff-block"
					aria-labelledby="adm-diff-title"
				>
					<h3 className="t-label" id="adm-diff-title">
						{m.admin_audit_diff()}
					</h3>
					<Diff entry={entry} />
				</section>
			</div>
		</Dialog>
	);
}

/** Every action that changes data or permissions, with filters and a before-and-after for each. */
export function AuditScreen({
	view,
	...handlers
}: { view: AuditView } & AuditHandlers) {
	const { entries, now } = view;
	const [actor, setActor] = useState("all");
	const [action, setAction] = useState("all");
	const [result, setResult] = useState("all");
	const [target, setTarget] = useState(view.target ?? "");
	const [from, setFrom] = useState("");
	const [to, setTo] = useState("");
	const [page, setPage] = useState(1);
	const [openId, setOpenId] = useState<string | null>(null);

	const actors = [
		...new Map(
			entries.filter((e) => e.actor).map((e) => [e.actor?.id, e.actor]),
		).values(),
	];
	const actions = [...new Set(entries.map((e) => e.action))].sort();
	const rangeOk = !(from && to && from > to);
	const q = norm(target.trim());
	const list = entries.filter((e) => {
		const day = dayOf(e.at);
		return (
			(actor === "all" || e.actor?.id === actor) &&
			(action === "all" || e.action === action) &&
			(result === "all" || e.result === result) &&
			(!q || norm(e.target).includes(q)) &&
			(!rangeOk || ((!from || day >= from) && (!to || day <= to)))
		);
	});
	const pages = Math.max(1, Math.ceil(list.length / pageSize));
	const current = Math.min(page, pages);
	const start = (current - 1) * pageSize;
	const rows = list.slice(start, start + pageSize);
	const reset = (fn: () => void) => () => {
		fn();
		setPage(1);
	};
	const opened = entries.find((e) => e.id === openId) ?? null;

	const label = (text: string, control: React.ReactNode) => (
		<div className="adm-filter">
			<span className="adm-filter__label">{text}</span>
			{control}
		</div>
	);
	const detailsButton = (e: AuditDetailView) => (
		<Button
			size="sm"
			variant="ghost"
			aria-haspopup="dialog"
			aria-label={m.admin_audit_details_label({
				action: actionLabel(e.action),
				target: e.target,
			})}
			onClick={() => setOpenId(e.id)}
		>
			{m.admin_audit_details()}
		</Button>
	);
	const when = (e: AuditDetailView) => (
		<div className="adm-time">
			<time dateTime={e.at}>{date(e.at, "datetime")}</time>
			<span className="t-caption">{relative(e.at, { now })}</span>
		</div>
	);
	const what = (e: AuditDetailView) => (
		<div className="adm-actioncell">
			<span>{actionLabel(e.action)}</span>
			<span className="t-mono t-caption">{e.action}</span>
		</div>
	);

	return (
		<Page width="wide" className="adm">
			<PageHeader
				title={m.common_route_admin_audit()}
				description={m.admin_audit_lead()}
				actions={
					<Menu
						label={m.admin_audit_export()}
						align="end"
						trigger={
							<Button iconStart="download" iconEnd="chevron-down">
								{m.admin_audit_export()}
							</Button>
						}
						items={(["csv", "json"] as const).map((format) => ({
							label: (format === "csv"
								? m.admin_audit_export_csv
								: m.admin_audit_export_json)({ n: number(list.length) }),
							icon: "download" as const,
							onSelect: () =>
								handlers.onExport?.(
									format,
									list.map((e) => e.id),
								),
						}))}
					/>
				}
			/>
			<div className="adm-host">
				<search
					className="adm-audit-filters"
					aria-label={m.admin_audit_filters_label()}
				>
					{label(
						m.admin_audit_filter_actor(),
						<Select
							size="sm"
							aria-label={m.admin_audit_filter_actor()}
							value={actor}
							onValueChange={(next) => {
								setActor(next);
								setPage(1);
							}}
							options={[
								{ value: "all", label: m.admin_audit_filter_anyone() },
								...actors.map((a) => ({
									value: a?.id ?? "",
									label: a?.name ?? "",
								})),
							]}
						/>,
					)}
					{label(
						m.admin_audit_filter_action(),
						<Select
							size="sm"
							aria-label={m.admin_audit_filter_action()}
							value={action}
							onValueChange={(next) => {
								setAction(next);
								setPage(1);
							}}
							options={[
								{ value: "all", label: m.admin_audit_filter_any_action() },
								...actions.map((a) => ({ value: a, label: actionLabel(a) })),
							]}
						/>,
					)}
					<div className="adm-filter">
						<span className="adm-filter__label" aria-hidden="true">
							{m.admin_audit_filter_target()}
						</span>
						<SearchInput
							className="av-input--sm adm-search"
							aria-label={m.admin_audit_filter_target()}
							placeholder={m.admin_audit_filter_target_ph()}
							value={target}
							onChange={(event) => {
								setTarget(event.target.value);
								setPage(1);
							}}
						/>
					</div>
					<Field label={m.admin_audit_filter_from()}>
						<Input
							size="sm"
							type="date"
							value={from}
							onChange={(event) => {
								setFrom(event.target.value);
								setPage(1);
							}}
						/>
					</Field>
					<Field
						label={m.admin_audit_filter_to()}
						error={rangeOk ? undefined : m.admin_audit_err_range()}
					>
						<Input
							size="sm"
							type="date"
							value={to}
							onChange={(event) => {
								setTo(event.target.value);
								setPage(1);
							}}
						/>
					</Field>
					{label(
						m.admin_audit_filter_result(),
						<Select
							size="sm"
							aria-label={m.admin_audit_filter_result()}
							value={result}
							onValueChange={(next) => {
								setResult(next);
								setPage(1);
							}}
							options={[
								{ value: "all", label: m.admin_audit_filter_any_result() },
								{ value: "success", label: m.admin_result_success() },
								{ value: "denied", label: m.admin_result_denied() },
								{ value: "failure", label: m.admin_result_failure() },
							]}
						/>,
					)}
					<div className="adm-audit-filters__end">
						<Button
							size="sm"
							variant="ghost"
							iconStart="x"
							onClick={reset(() => {
								setActor("all");
								setAction("all");
								setResult("all");
								setTarget("");
								setFrom("");
								setTo("");
							})}
						>
							{m.admin_filter_clear()}
						</Button>
					</div>
				</search>
				<p className="t-sm t-secondary" aria-live="polite">
					{list.length
						? m.admin_audit_count({
								from: number(start + 1),
								to: number(start + rows.length),
								n: number(list.length),
								total: number(entries.length),
							})
						: ""}
				</p>
				{!entries.length ? (
					<div className="card">
						<EmptyCard
							icon="history"
							title={m.admin_audit_empty_title()}
							text={m.admin_audit_empty_text()}
						/>
					</div>
				) : !list.length ? (
					<div className="card">
						<EmptyCard
							icon="filter"
							title={m.admin_filter_none_title()}
							text={m.admin_audit_none()}
						/>
					</div>
				) : (
					<>
						<div className="adm-wide-only adm-audit-wrap">
							<Table
								caption={m.admin_audit_caption()}
								className="adm-tbl adm-audit-table"
							>
								<thead>
									<tr>
										<Th>{m.admin_audit_col_time()}</Th>
										<Th>{m.admin_audit_col_actor()}</Th>
										<Th>{m.admin_audit_col_action()}</Th>
										<Th>{m.admin_audit_col_target()}</Th>
										<Th>{m.admin_audit_col_result()}</Th>
										<Th className="adm-audit-ip">{m.admin_audit_col_ip()}</Th>
										<Th shrink>
											<span className="sr-only">{m.admin_col_actions()}</span>
										</Th>
									</tr>
								</thead>
								<tbody>
									{rows.map((e) => (
										<tr key={e.id}>
											<Td className="adm-nowrap">{when(e)}</Td>
											<Td>
												<UserChip actor={e.actor} />
											</Td>
											<Td>{what(e)}</Td>
											<Td className="adm-target">
												<span className="t-mono" title={e.target}>
													{e.target}
												</span>
											</Td>
											<Td>
												<ResultBadge result={e.result} />
											</Td>
											<Td className="t-mono t-sm t-secondary adm-audit-ip">
												{e.ip}
											</Td>
											<Td shrink>{detailsButton(e)}</Td>
										</tr>
									))}
								</tbody>
							</Table>
						</div>
						<ul
							className="adm-cards adm-narrow-only"
							aria-label={m.admin_audit_caption()}
						>
							{rows.map((e) => (
								<li key={e.id} className="adm-card" data-id={e.id}>
									<div className="adm-card__head">
										<div className="adm-card__title">{what(e)}</div>
										<div className="adm-card__state">
											<ResultBadge result={e.result} />
											<div className="adm-card__action">{detailsButton(e)}</div>
										</div>
									</div>
									<dl className="adm-card__facts">
										<div>
											<dt>{m.admin_audit_col_time()}</dt>
											<dd>{when(e)}</dd>
										</div>
										<div>
											<dt>{m.admin_audit_col_actor()}</dt>
											<dd>
												<UserChip actor={e.actor} />
											</dd>
										</div>
										<div className="adm-card__wide">
											<dt>{m.admin_audit_col_target()}</dt>
											<dd>
												<span className="adm-target">
													<span className="t-mono" title={e.target}>
														{e.target}
													</span>
												</span>
											</dd>
										</div>
									</dl>
								</li>
							))}
						</ul>
						{pages > 1 ? (
							<div className="adm-pager">
								<AdminPager page={current} pages={pages} onChange={setPage} />
							</div>
						) : null}
					</>
				)}
			</div>
			{opened ? (
				<Detail entry={opened} onClose={() => setOpenId(null)} />
			) : null}
		</Page>
	);
}
