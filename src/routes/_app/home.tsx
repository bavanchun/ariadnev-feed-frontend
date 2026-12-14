import { createFileRoute } from "@tanstack/react-router";
import { HomeScreen } from "#/features/home/home-screen";
import { preloadHomeTiles } from "#/features/home/preload-tiles";
import { useSession } from "#/lib/query/session";

// The member's home: a bento board of tiles. The layout guard is the `_app` layout's. The tiles'
// data is loaded before the board renders, so the server draws it in place of loading skeletons.
export const Route = createFileRoute("/_app/home")({
	loader: ({ context }) => preloadHomeTiles(context.queryClient),
	component: HomeRoute,
});

function HomeRoute() {
	const session = useSession();
	return (
		<HomeScreen
			userName={session?.displayName}
			storageScope={session?.githubLogin}
		/>
	);
}
