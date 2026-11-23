import { createFileRoute } from "@tanstack/react-router";
import { ForgotPasswordPage } from "#/features/auth/auth-pages";

export const Route = createFileRoute("/_bare/forgot-password")({
	component: ForgotPasswordPage,
});
