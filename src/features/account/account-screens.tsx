import type { ReactNode } from "react";
import { FeatureScreen } from "#/app/feature-screen";
import type { ViewOf } from "#/app/feature-sources";
import { Button } from "#/components/ui/actions";
import { UnavailableState } from "#/components/ui/states/unavailable-state";
import { m } from "#/i18n/paraglide/messages.js";
import type { Feature } from "#/lib/api/features";
import { useCsrfToken, useSession } from "#/lib/query/session";
import { AccountPage } from "./account-page";
import { AccountProfile } from "./account-profile";
import { AiPage } from "./ai-view";
import { CollectionPage } from "./collection-view";
import { CollectionsPage } from "./collections-view";
import { KeysPage } from "./keys-view";
import { NotificationsPage } from "./notifications-view";
import { PreferencesPanel } from "./preferences-panel";
import { SavedPage } from "./saved-view";

/**
 * A header action the screen will have once its API exists. It stays in the frame, disabled,
 * and says why to assistive technology, so the layout is the designed one.
 */
function PendingAction({
	label,
	icon,
	variant,
}: {
	label: string;
	icon: "github" | "plus" | "sliders" | "check";
	variant?: "primary" | "ghost";
}) {
	const reason = `acc-pending-${icon}`;
	return (
		<>
			<Button
				disabled
				variant={variant}
				iconStart={icon}
				aria-describedby={reason}
			>
				{label}
			</Button>
			<span id={reason} className="sr-only">
				{m.account_action_unavailable()}
			</span>
		</>
	);
}

/**
 * A screen whose data comes from the API: the populated component when the API offers the feature
 * and a source exists for it, otherwise the page header and its frame with the designed
 * unavailable state.
 */
function ApiScreen<F extends Feature>({
	feature,
	unavailable,
	render,
	title,
	lead,
	actions,
	nav,
	current,
	breadcrumbs,
	params,
	width,
}: {
	feature: F;
	unavailable: ReactNode;
	/** The populated screen; left out while the screen has no view model yet. */
	render?: (view: ViewOf<F>, framed: ReactNode) => ReactNode;
	title: string;
	lead: string;
	actions?: ReactNode;
	nav?: boolean;
	current?: string;
	breadcrumbs?: Parameters<typeof AccountPage>[0]["breadcrumbs"];
	params?: unknown;
	/** The content width of the screen's frame; `narrow` where the populated screen is narrow. */
	width?: Parameters<typeof AccountPage>[0]["width"];
}) {
	const framed = (
		<AccountPage
			width={width}
			title={title}
			lead={lead}
			actions={actions}
			nav={nav}
			current={current}
			breadcrumbs={breadcrumbs}
		>
			{unavailable}
		</AccountPage>
	);
	return (
		<FeatureScreen
			feature={feature}
			params={params}
			unavailable={framed}
			render={render ? (view) => render(view, framed) : () => framed}
		/>
	);
}

export function SavedScreen() {
	return (
		<ApiScreen
			nav={false}
			feature="savedItems"
			title={m.common_route_saved()}
			lead={m.account_saved_lead()}
			actions={<PendingAction icon="github" label={m.account_saved_import()} />}
			unavailable={<UnavailableState feature="saved" />}
			render={(view, framed) =>
				view.kind === "list" ? <SavedPage view={view} /> : framed
			}
		/>
	);
}

export function CollectionsScreen() {
	return (
		<ApiScreen
			nav={false}
			feature="collections"
			title={m.common_route_collections()}
			lead={m.account_collections_lead()}
			actions={
				<>
					<PendingAction icon="github" label={m.account_saved_import()} />
					<PendingAction
						icon="plus"
						variant="primary"
						label={m.account_coll_new()}
					/>
				</>
			}
			unavailable={<UnavailableState feature="collections" />}
			render={(view, framed) =>
				view.kind === "list" ? <CollectionsPage view={view} /> : framed
			}
		/>
	);
}

export function CollectionScreen({ collectionId }: { collectionId: string }) {
	return (
		<ApiScreen
			nav={false}
			feature="collections"
			params={{ collectionId }}
			title={m.common_route_collection()}
			lead={m.account_collection_lead()}
			breadcrumbs={[
				{ label: m.common_route_collections(), href: "/collections" },
				{ label: m.common_route_collection() },
			]}
			unavailable={<UnavailableState feature="collections" />}
			render={(view, framed) =>
				view.kind === "detail" ? <CollectionPage view={view} /> : framed
			}
		/>
	);
}

export function ImportStarsScreen() {
	return (
		<ApiScreen
			nav={false}
			feature="savedItems"
			width="narrow"
			title={m.common_route_import_stars()}
			lead={m.account_import_lead()}
			breadcrumbs={[
				{ label: m.common_route_saved(), href: "/saved" },
				{ label: m.common_route_import_stars() },
			]}
			unavailable={<UnavailableState feature="importStars" />}
		/>
	);
}

export function ProfileScreen() {
	const session = useSession();
	const csrfToken = useCsrfToken(session !== null);
	return (
		<AccountPage
			current="account"
			title={m.common_route_account()}
			lead={m.account_profile_lead()}
		>
			{session ? (
				<AccountProfile session={session} csrfToken={csrfToken} />
			) : (
				<UnavailableState feature="profile" />
			)}
		</AccountPage>
	);
}

export function PreferencesScreen() {
	return (
		<AccountPage
			current="account-prefs"
			title={m.common_route_account_prefs()}
			lead={m.account_prefs_lead()}
		>
			<div className="acc-stack acc-panels">
				<PreferencesPanel />
			</div>
		</AccountPage>
	);
}

export function ApiKeysScreen() {
	return (
		<ApiScreen
			feature="apiKeys"
			current="account-keys"
			title={m.common_route_account_keys()}
			lead={m.account_keys_lead()}
			actions={
				<PendingAction
					icon="plus"
					variant="primary"
					label={m.account_action_create_key()}
				/>
			}
			unavailable={<UnavailableState feature="apiKeys" />}
			render={(view) => <KeysPage view={view} />}
		/>
	);
}

export function AiKeysScreen() {
	return (
		<ApiScreen
			feature="aiKeys"
			current="account-ai"
			title={m.common_route_account_ai()}
			lead={m.account_ai_lead()}
			unavailable={<UnavailableState feature="aiKeys" />}
			render={(view) => <AiPage view={view} />}
		/>
	);
}

export function PrivacyScreen() {
	return (
		<ApiScreen
			feature="me"
			current="account-privacy"
			title={m.common_route_account_privacy()}
			lead={m.account_privacy_lead()}
			unavailable={
				<UnavailableState
					feature="privacy"
					note={m.account_privacy_position()}
				/>
			}
		/>
	);
}

export function NotificationsScreen() {
	return (
		<ApiScreen
			feature="notifications"
			current="notifications"
			title={m.common_route_notifications()}
			lead={m.account_notifications_lead()}
			actions={
				<>
					<PendingAction
						icon="sliders"
						variant="ghost"
						label={m.account_notif_settings()}
					/>
					<PendingAction icon="check" label={m.account_notif_mark_all()} />
				</>
			}
			unavailable={<UnavailableState feature="notifications" />}
			render={(view) => <NotificationsPage view={view} />}
		/>
	);
}
