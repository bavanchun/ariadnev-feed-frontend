import { createFileRoute } from "@tanstack/react-router";
import { SignInPage } from "#/features/auth/auth-pages";
import { validateAuthSearch } from "#/features/auth/auth-search";

export const Route = createFileRoute("/_bare/sign-in")({
	validateSearch: validateAuthSearch,
	component: Page,
});

function Page() {
	return <SignInPage search={Route.useSearch()} />;
}
