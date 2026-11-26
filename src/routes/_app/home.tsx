import { createFileRoute } from "@tanstack/react-router";
import { HomeScreen } from "#/features/home/home-screen";
import { useSession } from "#/lib/query/session";

// The member's home: a bento board of tiles. The layout guard is the `_app` layout's.
export const Route = createFileRoute("/_app/home")({ component: HomeRoute });

function HomeRoute() {
	const session = useSession();
	return (
		<HomeScreen
			userName={session?.displayName}
			storageScope={session?.githubLogin}
		/>
	);
}
