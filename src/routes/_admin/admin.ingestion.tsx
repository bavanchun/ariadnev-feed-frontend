import { createFileRoute } from "@tanstack/react-router";
import { AdminRoute } from "#/features/admin/admin-route";
import { adminHeaders } from "#/features/admin/admin-screens";

export const Route = createFileRoute("/_admin/admin/ingestion")({
	headers: adminHeaders,
	component: () => <AdminRoute screen="ingestion" />,
});
