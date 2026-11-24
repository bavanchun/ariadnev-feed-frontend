import { useState } from "react";
import { AppLink } from "#/app/app-link";
import { useNow } from "#/app/clock";
import { Icon } from "#/components/icon/icon";
import type { IconName } from "#/components/icon/icon-names";
import { Button } from "#/components/ui/actions";
import { Avatar } from "#/components/ui/display/avatar";
import { Badge } from "#/components/ui/display/badge";
import { List, ListRow } from "#/components/ui/display/list";
import { Field } from "#/components/ui/inputs/field";
import { Input } from "#/components/ui/inputs/input";
import { m } from "#/i18n/paraglide/messages.js";
import { date, relative } from "#/lib/format";
import { AccPanel } from "./acc-panel";
import { AccountPage } from "./account-page";
import type {
	AccountView,
	DeviceSession,
	SignInMethod,
	SignInProvider,
} from "./model";

const providerIcon: Record<SignInProvider, IconName> = {
	github: "github",
	google: "google",
	email: "mail",
};
const providerName: Record<SignInProvider, () => string> = {
	github: () => "GitHub",
	google: () => "Google",
	email: m.account_methods_email,
};
const notConnected: Record<SignInProvider, () => string> = {
	github: m.account_methods_not_connected_github,
	google: m.account_methods_not_connected_google,
	email: m.account_methods_not_connected_email,
};

/** The write handlers of the account screen; a handler that is absent leaves its control disabled. */
export type AccountHandlers = {
	onSaveProfile?: (profile: { displayName: string; handle: string }) => void;
	onChangeEmail?: () => void;
	onConnect?: (provider: SignInProvider) => void;
	onDisconnect?: (provider: SignInProvider) => void;
	onSignOutDevice?: (id: string) => void;
	onSignOutOthers?: () => void;
};

function ProfilePanel({
	view,
	onSaveProfile,
	onChangeEmail,
}: { view: AccountView } & Pick<
	AccountHandlers,
	"onSaveProfile" | "onChangeEmail"
>) {
	const [name, setName] = useState(view.displayName);
	const [handle, setHandle] = useState(view.handle);
	const changed = name !== view.displayName || handle !== view.handle;
	return (
		<AccPanel id="profile" title={m.account_profile_title()}>
			<form
				className="acc-profile"
				noValidate
				onSubmit={(event) => {
					event.preventDefault();
					onSaveProfile?.({ displayName: name.trim(), handle });
				}}
			>
				<div className="acc-profile__id">
					<span className="acc-avatar-host">
						<Avatar size="xl" name={view.displayName} />
					</span>
					<p className="t-caption">{m.account_profile_avatar_note()}</p>
				</div>
				<div className="acc-profile__fields">
					<div className="acc-form-grid">
						<div className="acc-fieldbox">
							<Field
								label={m.account_profile_name()}
								hint={m.account_profile_name_help()}
							>
								<Input
									value={name}
									maxLength={64}
									autoComplete="name"
									required
									onChange={(event) => setName(event.target.value)}
								/>
							</Field>
						</div>
						<div className="acc-fieldbox">
							<Field
								label={m.account_profile_handle()}
								hint={m.account_profile_handle_help()}
							>
								<span className="av-input-wrap">
									<Icon
										name="at-sign"
										size={16}
										className="av-input-wrap__lead"
									/>
									<Input
										value={handle}
										maxLength={39}
										autoComplete="username"
										spellCheck={false}
										required
										onChange={(event) => setHandle(event.target.value)}
									/>
								</span>
							</Field>
						</div>
					</div>
					<div className="acc-email">
						<div className="acc-email__main">
							<span className="av-field__label">
								{m.account_profile_email()}
							</span>
							<span className="acc-email__value">{view.email}</span>
							<span className="av-field__help">
								{m.account_profile_email_help()}
							</span>
						</div>
						<Button size="sm" disabled={!onChangeEmail} onClick={onChangeEmail}>
							{m.account_profile_change_email()}
						</Button>
					</div>
					<div className="acc-form-actions">
						<Button
							variant="ghost"
							disabled={!changed}
							onClick={() => {
								setName(view.displayName);
								setHandle(view.handle);
							}}
						>
							{m.account_profile_reset()}
						</Button>
						<Button
							variant="primary"
							type="submit"
							disabled={!changed || !onSaveProfile}
						>
							{m.account_profile_save()}
						</Button>
					</div>
				</div>
			</form>
		</AccPanel>
	);
}

function MethodRow({
	method,
	only,
	onConnect,
	onDisconnect,
}: {
	method: SignInMethod;
	only: boolean;
} & Pick<AccountHandlers, "onConnect" | "onDisconnect">) {
	const connected = method.since !== undefined;
	return (
		<ListRow
			start={
				<span className="acc-method__icon">
					<Icon name={providerIcon[method.provider]} size={18} />
				</span>
			}
			title={providerName[method.provider]()}
			meta={
				connected
					? m.account_methods_connected_as({
							account: method.account ?? "",
							when: date(method.since as string, "medium"),
						})
					: notConnected[method.provider]()
			}
			end={
				connected ? (
					<Button
						variant="danger-ghost"
						size="sm"
						disabled={only || !onDisconnect}
						onClick={() => onDisconnect?.(method.provider)}
					>
						{m.account_methods_disconnect()}
					</Button>
				) : (
					<Button
						size="sm"
						disabled={!onConnect}
						onClick={() => onConnect?.(method.provider)}
					>
						{m.account_methods_connect()}
					</Button>
				)
			}
		/>
	);
}

function SessionRow({
	session,
	now,
	onSignOut,
}: {
	session: DeviceSession;
	now: Date;
	onSignOut?: (id: string) => void;
}) {
	return (
		<ListRow
			start={
				<span className="acc-method__icon">
					<Icon name={session.device} size={18} />
				</span>
			}
			title={
				<>
					{m.account_sessions_device({
						browser: session.browser,
						os: session.os,
					})}
					{session.current ? (
						<span className="acc-inline-badge">
							<Badge tone="brand" dot>
								{m.account_sessions_this_device()}
							</Badge>
						</span>
					) : null}
				</>
			}
			meta={
				<span suppressHydrationWarning>
					{m.account_sessions_meta({
						city: session.city,
						ip: session.ip,
						when: session.current
							? m.account_sessions_active_now()
							: relative(session.lastSeenAt, { now }),
					})}
				</span>
			}
			end={
				session.current ? null : (
					<Button
						variant="ghost"
						size="sm"
						disabled={!onSignOut}
						onClick={() => onSignOut?.(session.id)}
					>
						{m.account_sessions_sign_out()}
					</Button>
				)
			}
		/>
	);
}

/**
 * The account screen: the profile form, the ways to sign in and the devices signed in. Saving,
 * connecting and signing out are the caller's; without a handler the control stays, disabled.
 */
export function AccountPageView({
	view,
	unread,
	...handlers
}: {
	view: AccountView;
	/** Unread notifications for the strip's count. */
	unread?: number;
} & AccountHandlers) {
	const now = useNow();
	const connected = view.methods.filter((method) => method.since).length;
	const others = view.sessions.filter((session) => !session.current);
	return (
		<AccountPage
			current="account"
			unread={unread}
			title={m.common_route_account()}
			lead={m.account_profile_lead()}
		>
			<div className="acc-stack acc-panels">
				<ProfilePanel
					view={view}
					onSaveProfile={handlers.onSaveProfile}
					onChangeEmail={handlers.onChangeEmail}
				/>
				<AccPanel
					id="methods"
					title={m.account_methods_title()}
					desc={m.account_methods_desc()}
				>
					<List divided className="acc-methods">
						{view.methods.map((method) => (
							<MethodRow
								key={method.provider}
								method={method}
								only={connected === 1 && method.since !== undefined}
								onConnect={handlers.onConnect}
								onDisconnect={handlers.onDisconnect}
							/>
						))}
					</List>
				</AccPanel>
				<AccPanel
					id="sessions"
					title={m.account_sessions_title()}
					desc={m.account_sessions_desc()}
					actions={
						<Button
							size="sm"
							iconStart="log-out"
							disabled={others.length === 0 || !handlers.onSignOutOthers}
							onClick={handlers.onSignOutOthers}
						>
							{m.account_sessions_sign_out_others()}
						</Button>
					}
				>
					<List divided className="acc-sessions">
						{view.sessions.map((session) => (
							<SessionRow
								key={session.id}
								session={session}
								now={now}
								onSignOut={handlers.onSignOutDevice}
							/>
						))}
					</List>
				</AccPanel>
				<p className="t-sm t-muted">
					{m.account_profile_danger_pointer()}{" "}
					<AppLink href="/account/privacy?focus=delete">
						{m.account_profile_danger_link()}
					</AppLink>
				</p>
			</div>
		</AccountPage>
	);
}
