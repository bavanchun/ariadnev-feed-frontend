import { createFileRoute, Outlet } from "@tanstack/react-router";
import { guardRequest } from "#/app/guard";
import { ShellFrame } from "#/app/layouts/shell-frame";
import { PendingScreen } from "#/app/system-screens/pending-screen";

// The app layout: top bar, sidebar or rail, main region and the phone tab bar.
export const Route = createFileRoute("/_app")({
	beforeLoad: ({ context, location }) =>
		guardRequest({ viewer: context.session, location }),
	pendingComponent: PendingScreen,
	component: AppLayout,
});

function AppLayout() {
	return (
		<ShellFrame layout="app">
			<Outlet />
		</ShellFrame>
	);
}
