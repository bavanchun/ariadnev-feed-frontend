import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordPage } from "#/features/auth/auth-pages";

export const Route = createFileRoute("/_bare/reset-password")({
	component: ResetPasswordPage,
});
