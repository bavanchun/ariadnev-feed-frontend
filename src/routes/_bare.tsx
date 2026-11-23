import { createFileRoute, Outlet } from "@tanstack/react-router";
import { guardRequest } from "#/app/guard";
import { BareFrame } from "#/app/layouts/bare-frame";
import { PendingScreen } from "#/app/system-screens/pending-screen";

// The bare layout: no chrome. Landing, sign-in and the flow screens bring their own.
export const Route = createFileRoute("/_bare")({
	beforeLoad: ({ context, location }) =>
		guardRequest({ viewer: context.session, location }),
	pendingComponent: PendingScreen,
	component: BareLayout,
});

function BareLayout() {
	return (
		<BareFrame>
			<Outlet />
		</BareFrame>
	);
}
