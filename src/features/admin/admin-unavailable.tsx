import type { ReactNode } from "react";
import { Page, PageHeader } from "#/app/shell/page-header";
import { SearchInput, Select } from "#/components/ui/inputs";
import {
	type UnavailableFeature,
	UnavailableState,
} from "#/components/ui/states/unavailable-state";
import { m } from "#/i18n/paraglide/messages.js";
import type { AdminScreenId } from "./admin-screens";
import "./admin.css";

type Frame = {
	title: () => string;
	lead?: () => string;
	feature: UnavailableFeature;
	/** The controls that frame the page, switched off until the feature is there. */
	toolbar?: ReactNode;
};

const search = (label: () => string, placeholder: () => string) => (
	<SearchInput
		className="av-input--sm adm-search"
		aria-label={label()}
		placeholder={placeholder()}
		disabled
	/>
);

const frames: Record<AdminScreenId, Frame> = {
	overview: {
		title: m.common_route_admin,
		feature: "adminOverview",
	},
	sources: {
		title: m.common_route_admin_sources,
		lead: m.admin_src_lead,
		feature: "adminSources",
		toolbar: search(m.admin_src_search, m.admin_src_search_ph),
	},
	moderation: {
		title: m.common_route_admin_moderation,
		feature: "adminModeration",
	},
	digests: {
		title: m.common_route_admin_digests,
		feature: "adminDigests",
	},
	users: {
		title: m.common_route_admin_users,
		lead: m.admin_users_lead,
		feature: "adminUsers",
		toolbar: (
			<>
				{search(m.admin_users_search, m.admin_users_search_ph)}
				<Select
					size="sm"
					aria-label={m.admin_users_filter_role()}
					value=""
					disabled
					options={[{ value: "", label: m.admin_users_all_roles() }]}
				/>
			</>
		),
	},
	ingestion: {
		title: m.common_route_admin_ingestion,
		feature: "adminIngestion",
	},
	api: {
		title: m.common_route_admin_api,
		feature: "adminApi",
	},
	audit: {
		title: m.common_route_admin_audit,
		lead: m.admin_audit_lead,
		feature: "adminAudit",
		toolbar: (
			<Select
				size="sm"
				aria-label={m.admin_audit_filter_actor()}
				value=""
				disabled
				options={[{ value: "", label: m.admin_audit_anyone() }]}
			/>
		),
	},
};

/**
 * An admin screen while its API is not there: the page header of the design, the controls that
 * frame the page switched off with the reason, and the state that names the feature. It shows no
 * rows and no figures.
 */
export function AdminUnavailable({ screen }: { screen: AdminScreenId }) {
	const frame = frames[screen];
	return (
		<Page width="wide" className="adm">
			<PageHeader
				title={frame.title()}
				description={frame.lead ? frame.lead() : undefined}
			/>
			{frame.toolbar ? (
				<>
					<div className="adm-toolbar">
						<div className="adm-toolbar__filters adm-toolbar__filters--start">
							{frame.toolbar}
						</div>
					</div>
					<p className="t-sm t-muted adm-toolbar__reason">
						{m.admin_toolbar_reason()}
					</p>
				</>
			) : null}
			<UnavailableState feature={frame.feature} />
		</Page>
	);
}
