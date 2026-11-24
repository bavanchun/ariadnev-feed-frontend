import { createFileRoute } from "@tanstack/react-router";
import { SignInPage, validateAuthSearch } from "#/features/auth/auth-pages";

export const Route = createFileRoute("/_bare/sign-in")({
	validateSearch: validateAuthSearch,
	component: Page,
});

function Page() {
	return <SignInPage search={Route.useSearch()} />;
}
