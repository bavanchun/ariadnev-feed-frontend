import { createFileRoute, Outlet } from "@tanstack/react-router";
import { guardRequest } from "#/app/guard";
import { ShellFrame } from "#/app/layouts/shell-frame";
import { PendingScreen } from "#/app/system-screens/pending-screen";
import { adminHeaders } from "#/features/admin/admin-screens";

// The admin layout: the app's top bar with the admin sidebar group, and the strip on phones.
// Everyone who is not an admin gets the 403 screen.
export const Route = createFileRoute("/_admin")({
	beforeLoad: ({ context, location }) =>
		guardRequest({ viewer: context.session, location }),
	headers: adminHeaders,
	pendingComponent: PendingScreen,
	component: AdminLayout,
});

function AdminLayout() {
	return (
		<ShellFrame layout="admin">
			<Outlet />
		</ShellFrame>
	);
}
