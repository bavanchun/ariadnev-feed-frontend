import { useState } from "react";
import { AppLink } from "#/app/app-link";
import { Page, PageHeader } from "#/app/shell/page-header";
import { Icon } from "#/components/icon/icon";
import type { IconName } from "#/components/icon/icon-names";
import { Button, buttonVariants } from "#/components/ui/actions";
import { Avatar } from "#/components/ui/display/avatar";
import { Badge } from "#/components/ui/display/badge";
import { List, ListRow } from "#/components/ui/display/list";
import { Table, Td, Th } from "#/components/ui/display/table";
import { SearchInput, Select } from "#/components/ui/inputs";
import { Sheet } from "#/components/ui/overlays/sheet";
import { m } from "#/i18n/paraglide/messages.js";
import { getLocale } from "#/i18n/paraglide/runtime.js";
import { cn } from "#/lib/cn";
import { date, number, relative } from "#/lib/format";
import {
	AdminPager,
	actionLabel,
	EmptyCard,
	FitSelect,
	resultLabel,
	StatusBadge,
} from "./admin-parts";
import type { UserRole, UserRowView, UsersView } from "./model";

const pageSize = 10;

/** What the screen asks for; each is a no-op in the kit. */
export type UsersHandlers = {
	onChangeRole?: (id: string, role: UserRole) => void;
	onChangeStatus?: (id: string, status: "active" | "suspended") => void;
};

const roleLabel: Record<UserRole, () => string> = {
	admin: m.admin_role_admin,
	member: m.admin_role_member,
};
const providerLabel = {
	github: m.auth_provider_github,
	google: m.auth_provider_google,
	email: m.admin_provider_email,
};
const providerIcon: Record<UserRowView["provider"], IconName> = {
	github: "github",
	google: "google",
	email: "mail",
};

type SortKey = "name" | "joined" | "lastSeen";
type Direction = "ascending" | "descending";
const sorts: [SortKey, Direction, () => string][] = [
	["name", "ascending", m.admin_users_sort_name_ascending],
	["name", "descending", m.admin_users_sort_name_descending],
	["joined", "descending", m.admin_users_sort_joined_descending],
	["joined", "ascending", m.admin_users_sort_joined_ascending],
	["lastSeen", "descending", m.admin_users_sort_last_seen_descending],
	["lastSeen", "ascending", m.admin_users_sort_last_seen_ascending],
];

const norm = (text: string) =>
	text
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.replace(/đ/g, "d")
		.replace(/Đ/g, "D")
		.toLowerCase();

function RoleBadge({ role }: { role: UserRole }) {
	return (
		<Badge icon={role === "admin" ? "shield" : "user"}>
			{roleLabel[role]()}
		</Badge>
	);
}

function UserStatus({ status }: { status: "active" | "suspended" }) {
	return status === "active" ? (
		<StatusBadge kind="ok">{m.admin_users_status_active()}</StatusBadge>
	) : (
		<StatusBadge kind="blocked">{m.admin_users_status_suspended()}</StatusBadge>
	);
}

function Provider({ user }: { user: UserRowView }) {
	return (
		<span className="adm-provider">
			<Icon name={providerIcon[user.provider]} size={14} />
			{providerLabel[user.provider]()}
		</span>
	);
}

function UserCell({
	user,
	me,
	onOpen,
}: {
	user: UserRowView;
	me: boolean;
	onOpen: () => void;
}) {
	return (
		<div className="adm-usercell">
			<Avatar name={user.name} initials={user.initials} size="sm" />
			<div className="adm-usercell__text">
				<button
					type="button"
					className="adm-linkbtn"
					aria-haspopup="dialog"
					onClick={onOpen}
				>
					{user.name}
				</button>
				<span className="adm-usercell__email">{user.email}</span>
			</div>
			{me ? <Badge tone="outline">{m.admin_users_you()}</Badge> : null}
		</div>
	);
}

/** Why a role or status change is not allowed, in words; empty when it is. */
function guards(user: UserRowView, users: UserRowView[], meId: string) {
	const activeAdmins = users.filter(
		(u) => u.role === "admin" && u.status === "active",
	).length;
	const role: string[] = [];
	if (user.role === "admin") {
		if (user.id === meId) role.push(m.admin_users_guard_self());
		if (user.status === "active" && activeAdmins <= 1) {
			role.push(m.admin_users_guard_last_admin());
		}
	} else if (user.status === "suspended") {
		role.push(m.admin_users_guard_suspended());
	}
	const suspend: string[] = [];
	if (user.status === "active") {
		if (user.id === meId) suspend.push(m.admin_users_guard_self_suspend());
		if (user.role === "admin" && activeAdmins <= 1) {
			suspend.push(m.admin_users_guard_last_admin());
		}
	}
	return { role, suspend };
}

function GuardNote({ id, reasons }: { id: string; reasons: string[] }) {
	if (!reasons.length) return null;
	return (
		<div className="adm-guard" id={id}>
			<Icon name="lock" size={16} />
			<div className="adm-guard__text">
				{reasons.map((reason) => (
					<p key={reason}>{reason}</p>
				))}
			</div>
		</div>
	);
}

function UserSheet({
	user,
	view,
	handlers,
	onClose,
}: {
	user: UserRowView;
	view: UsersView;
	handlers: UsersHandlers;
	onClose: () => void;
}) {
	const blocked = guards(user, view.users, view.meId);
	const toAdmin = user.role !== "admin";
	return (
		<Sheet open onOpenChange={(open) => !open && onClose()} title={user.name}>
			<div className="adm-drawer">
				<div className="stack adm-drawer__stack">
					<div className="adm-drawer__id">
						<Avatar name={user.name} initials={user.initials} size="xl" />
						<div className="stack adm-drawer__who">
							<span className="t-secondary adm-break">{user.email}</span>
							<div className="cluster adm-drawer__badges">
								<RoleBadge role={user.role} />
								<UserStatus status={user.status} />
								{user.id === view.meId ? (
									<Badge tone="outline">{m.admin_users_you()}</Badge>
								) : null}
							</div>
						</div>
					</div>
					<dl className="adm-dl">
						<div>
							<dt>{m.admin_users_handle()}</dt>
							<dd className="t-mono">@{user.handle}</dd>
						</div>
						<div>
							<dt>{m.admin_users_col_provider()}</dt>
							<dd>{providerLabel[user.provider]()}</dd>
						</div>
						<div>
							<dt>{m.admin_users_col_joined()}</dt>
							<dd>{date(`${user.joined}T12:00:00+07:00`, "long")}</dd>
						</div>
						<div>
							<dt>{m.admin_users_col_last_seen()}</dt>
							<dd>
								{date(user.lastSeen, "datetime")} ·{" "}
								{relative(user.lastSeen, { now: view.now })}
							</dd>
						</div>
						<div>
							<dt>{m.admin_users_keys()}</dt>
							<dd>
								{user.keys.total
									? m.admin_users_keys_value({
											n: number(user.keys.total),
											active: number(user.keys.active),
										})
									: m.admin_users_keys_none()}
							</dd>
						</div>
						<div>
							<dt>{m.admin_users_id()}</dt>
							<dd className="t-mono">{user.id}</dd>
						</div>
					</dl>
					<section className="adm-drawer__block" aria-labelledby="adm-d-role">
						<h3 className="t-label" id="adm-d-role">
							{m.admin_users_role_title()}
						</h3>
						<p className="t-sm t-secondary">
							{toAdmin
								? m.admin_users_role_help_member()
								: m.admin_users_role_help_admin()}
						</p>
						<div>
							<Button
								iconStart={toAdmin ? "shield" : "user"}
								disabled={blocked.role.length > 0}
								aria-describedby={
									blocked.role.length ? "adm-role-guard" : undefined
								}
								onClick={() =>
									handlers.onChangeRole?.(user.id, toAdmin ? "admin" : "member")
								}
							>
								{toAdmin
									? m.admin_users_make_admin()
									: m.admin_users_make_member()}
							</Button>
						</div>
						<GuardNote id="adm-role-guard" reasons={blocked.role} />
					</section>
					<section className="adm-drawer__block" aria-labelledby="adm-d-status">
						<h3 className="t-label" id="adm-d-status">
							{m.admin_users_status_title()}
						</h3>
						<p className="t-sm t-secondary">
							{user.status === "active"
								? m.admin_users_suspend_help()
								: m.admin_users_reactivate_help()}
						</p>
						<div>
							{user.status === "active" ? (
								<Button
									variant="danger-ghost"
									iconStart="ban"
									disabled={blocked.suspend.length > 0}
									aria-describedby={
										blocked.suspend.length ? "adm-susp-guard" : undefined
									}
									onClick={() =>
										handlers.onChangeStatus?.(user.id, "suspended")
									}
								>
									{m.admin_users_suspend()}
								</Button>
							) : (
								<Button
									iconStart="check-circle"
									onClick={() => handlers.onChangeStatus?.(user.id, "active")}
								>
									{m.admin_users_reactivate()}
								</Button>
							)}
						</div>
						<GuardNote id="adm-susp-guard" reasons={blocked.suspend} />
					</section>
					<section className="adm-drawer__block" aria-labelledby="adm-d-hist">
						<h3 className="t-label" id="adm-d-hist">
							{m.admin_users_history()}
						</h3>
						{user.history.length ? (
							<List divided className="adm-mini-log">
								{user.history.map((entry) => (
									<ListRow
										key={entry.id}
										title={actionLabel(entry.action)}
										meta={`${entry.actor?.name ?? m.admin_audit_system()} · ${relative(entry.at, { now: view.now })}`}
										end={
											entry.result !== "success" ? (
												<StatusBadge kind="blocked">
													{resultLabel[entry.result]()}
												</StatusBadge>
											) : undefined
										}
									/>
								))}
							</List>
						) : (
							<p className="t-sm t-muted">{m.admin_users_history_none()}</p>
						)}
						<AppLink
							className={buttonVariants({ variant: "link" })}
							href={`/admin/audit?target=${user.id}`}
						>
							{m.admin_users_history_all()}
							<Icon name="arrow-right" size={16} />
						</AppLink>
					</section>
				</div>
			</div>
		</Sheet>
	);
}

/** Members and admins. Writes go through the handler props, which the kit leaves as no-ops. */
export function UsersScreen({
	view,
	...handlers
}: { view: UsersView } & UsersHandlers) {
	const [query, setQuery] = useState("");
	const [role, setRole] = useState("all");
	const [status, setStatus] = useState("all");
	const [sort, setSort] = useState<{ key: SortKey; dir: Direction }>({
		key: "name",
		dir: "ascending",
	});
	const [page, setPage] = useState(1);
	const [openId, setOpenId] = useState<string | null>(null);

	const q = norm(query.trim());
	const dir = sort.dir === "ascending" ? 1 : -1;
	const list = view.users
		.filter(
			(u) =>
				(role === "all" || u.role === role) &&
				(status === "all" || u.status === status) &&
				(!q || norm(`${u.name} ${u.email} ${u.handle}`).includes(q)),
		)
		.sort((a, b) => {
			if (sort.key === "name")
				return a.name.localeCompare(b.name, getLocale()) * dir;
			const x = sort.key === "joined" ? a.joined : a.lastSeen;
			const y = sort.key === "joined" ? b.joined : b.lastSeen;
			return (x < y ? -1 : x > y ? 1 : 0) * dir;
		});
	const pages = Math.max(1, Math.ceil(list.length / pageSize));
	const current = Math.min(page, pages);
	const from = (current - 1) * pageSize;
	const rows = list.slice(from, from + pageSize);
	const opened = view.users.find((u) => u.id === openId) ?? null;

	const sortHeader = (key: SortKey, label: string, first: Direction) => (
		<Th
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

	return (
		<Page width="wide" className="adm">
			<PageHeader
				title={m.common_route_admin_users()}
				description={m.admin_users_lead()}
			/>
			<div className="adm-host">
				<div className="adm-toolbar">
					<div className="adm-toolbar__filters adm-toolbar__filters--start">
						<SearchInput
							className="av-input--sm adm-search"
							aria-label={m.admin_users_search()}
							placeholder={m.admin_users_search_ph()}
							value={query}
							onChange={(event) => {
								setQuery(event.target.value);
								setPage(1);
							}}
						/>
						<FitSelect
							labels={[
								m.admin_users_filter_all_roles(),
								m.admin_role_member(),
								m.admin_role_admin(),
							]}
							size="sm"
							aria-label={m.admin_users_filter_role()}
							value={role}
							onValueChange={(next) => {
								setRole(next);
								setPage(1);
							}}
							options={[
								{ value: "all", label: m.admin_users_filter_all_roles() },
								{ value: "member", label: m.admin_role_member() },
								{ value: "admin", label: m.admin_role_admin() },
							]}
						/>
						<FitSelect
							labels={[
								m.admin_users_filter_all_statuses(),
								m.admin_users_status_active(),
								m.admin_users_status_suspended(),
							]}
							size="sm"
							aria-label={m.admin_users_filter_status()}
							value={status}
							onValueChange={(next) => {
								setStatus(next);
								setPage(1);
							}}
							options={[
								{ value: "all", label: m.admin_users_filter_all_statuses() },
								{ value: "active", label: m.admin_users_status_active() },
								{ value: "suspended", label: m.admin_users_status_suspended() },
							]}
						/>
						<span className="adm-sort-host adm-narrow-only">
							<Select
								size="sm"
								aria-label={m.admin_users_col_last_seen()}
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
					<p className="t-sm t-secondary" aria-live="polite">
						{list.length
							? m.admin_users_count({
									from: number(from + 1),
									to: number(from + rows.length),
									n: number(list.length),
								})
							: ""}
					</p>
				</div>
				{!list.length ? (
					<div className="card">
						<EmptyCard
							icon="users"
							title={m.admin_filter_none_title()}
							text={m.admin_users_none()}
						/>
					</div>
				) : (
					<>
						<div className="adm-wide-only">
							<Table
								caption={m.admin_users_caption()}
								className="adm-tbl adm-users-wrap"
							>
								<thead>
									<tr>
										{sortHeader("name", m.admin_users_col_user(), "ascending")}
										<Th>{m.admin_users_col_role()}</Th>
										<Th>{m.admin_col_status()}</Th>
										<Th>{m.admin_users_col_provider()}</Th>
										{sortHeader(
											"joined",
											m.admin_users_col_joined(),
											"descending",
										)}
										{sortHeader(
											"lastSeen",
											m.admin_users_col_last_seen(),
											"descending",
										)}
									</tr>
								</thead>
								<tbody>
									{rows.map((user) => (
										<tr key={user.id}>
											<Td>
												<UserCell
													user={user}
													me={user.id === view.meId}
													onOpen={() => setOpenId(user.id)}
												/>
											</Td>
											<Td>
												<RoleBadge role={user.role} />
											</Td>
											<Td>
												<UserStatus status={user.status} />
											</Td>
											<Td className="adm-nowrap">
												<Provider user={user} />
											</Td>
											<Td className="adm-nowrap">
												<time dateTime={user.joined}>
													{date(`${user.joined}T12:00:00+07:00`, "medium")}
												</time>
											</Td>
											<Td className="adm-nowrap t-secondary">
												<time
													dateTime={user.lastSeen}
													title={date(user.lastSeen, "datetime")}
												>
													{relative(user.lastSeen, { now: view.now })}
												</time>
											</Td>
										</tr>
									))}
								</tbody>
							</Table>
						</div>
						<ul
							className="adm-cards adm-narrow-only"
							aria-label={m.admin_users_caption()}
						>
							{rows.map((user) => (
								<li key={user.id} className={cn("adm-card")} data-id={user.id}>
									<div className="adm-card__head">
										<div className="adm-card__title">
											<UserCell
												user={user}
												me={user.id === view.meId}
												onOpen={() => setOpenId(user.id)}
											/>
										</div>
										<div className="adm-card__state">
											<div className="adm-card__badges">
												<RoleBadge role={user.role} />
												<UserStatus status={user.status} />
											</div>
										</div>
									</div>
									<dl className="adm-card__facts">
										<div>
											<dt>{m.admin_users_col_provider()}</dt>
											<dd>
												<Provider user={user} />
											</dd>
										</div>
										<div>
											<dt>{m.admin_users_col_joined()}</dt>
											<dd>
												<time dateTime={user.joined}>
													{date(`${user.joined}T12:00:00+07:00`, "medium")}
												</time>
											</dd>
										</div>
										<div>
											<dt>{m.admin_users_col_last_seen()}</dt>
											<dd>
												<time dateTime={user.lastSeen}>
													{relative(user.lastSeen, { now: view.now })}
												</time>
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
				<UserSheet
					user={opened}
					view={view}
					handlers={handlers}
					onClose={() => setOpenId(null)}
				/>
			) : null}
		</Page>
	);
}
