import { createFileRoute } from "@tanstack/react-router";
import { titled } from "#/app/page-title";
import { m } from "#/i18n/paraglide/messages.js";
import { OfflinePage } from "#/pwa/offline-page";

export const Route = createFileRoute("/_bare/offline")({
	// `to` is the page the visitor was heading for; Retry goes back to it.
	validateSearch: (search: Record<string, unknown>): { to?: string } =>
		typeof search.to === "string" ? { to: search.to } : {},
	head: () => ({ meta: [{ title: titled(m.pwa_offline_h1()) }] }),
	component: function Offline() {
		const { to } = Route.useSearch();
		return <OfflinePage to={to} />;
	},
});
