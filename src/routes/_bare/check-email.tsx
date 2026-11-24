import { createFileRoute } from "@tanstack/react-router";
import { CheckEmailPage } from "#/features/auth/auth-pages";

export const Route = createFileRoute("/_bare/check-email")({
	component: CheckEmailPage,
});
