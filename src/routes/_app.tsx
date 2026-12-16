import { createFileRoute, Outlet } from "@tanstack/react-router";
import { guardRequest } from "#/app/guard";
import { ShellFrame } from "#/app/layouts/shell-frame";
import { useRankingEvents } from "#/app/live/use-ranking-events";
import { PendingScreen } from "#/app/system-screens/pending-screen";
import { LiveStreamContext } from "#/features/home/tiles/live-stream";
import { useFeature } from "#/lib/query/availability";

// The app layout: top bar, sidebar or rail, main region and the phone tab bar.
export const Route = createFileRoute("/_app")({
	beforeLoad: ({ context, location }) =>
		guardRequest({ viewer: context.session, location }),
	pendingComponent: PendingScreen,
	component: AppLayout,
});

function AppLayout() {
	const liveUpdates = useFeature("liveUpdates") === "available";
	const liveStream = useRankingEvents(liveUpdates);

	return (
		<LiveStreamContext.Provider value={liveStream}>
			<ShellFrame layout="app">
				<Outlet />
			</ShellFrame>
		</LiveStreamContext.Provider>
	);
}
