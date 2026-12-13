import { createFileRoute } from "@tanstack/react-router";
import { SignUpPage } from "#/features/auth/auth-pages";
import { validateAuthSearch } from "#/features/auth/auth-search";

export const Route = createFileRoute("/_bare/sign-up")({
	validateSearch: validateAuthSearch,
	component: Page,
});

function Page() {
	return <SignUpPage search={Route.useSearch()} />;
}
