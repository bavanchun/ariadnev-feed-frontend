import { createFileRoute } from "@tanstack/react-router";
import { OnboardingPage } from "#/features/auth/auth-pages";

export const Route = createFileRoute("/_bare/onboarding")({
	component: OnboardingPage,
});
