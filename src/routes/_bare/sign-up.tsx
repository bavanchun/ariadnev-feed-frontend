import { createFileRoute } from "@tanstack/react-router";
import { SignUpPage, validateAuthSearch } from "#/features/auth/auth-pages";

export const Route = createFileRoute("/_bare/sign-up")({
	validateSearch: validateAuthSearch,
	component: Page,
});

function Page() {
	return <SignUpPage search={Route.useSearch()} />;
}
