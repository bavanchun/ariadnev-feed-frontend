import { m } from "#/i18n/paraglide/messages.js";
import { getLocale } from "#/i18n/paraglide/runtime.js";

/** The version of the terms people opt in to; it appears in the text and stays on one line. */
export const consentVersion = "2026-09";

type Item = { id: string; label: () => string; detail?: () => string };

/**
 * Every consent fact in one place, so the landing page's privacy section, onboarding and the
 * account page read the same words: the two outcomes, the choices that are always kept, the one
 * kind of data recorded, the purposes, what is never affected and how to withdraw.
 */
export const consentTerms = {
	version: consentVersion,
	purposes: [
		{
			id: "home-order",
			label: m.auth_consent_purpose_home_order_label,
			detail: m.auth_consent_purpose_home_order_detail,
		},
		{
			id: "digest-selection",
			label: m.auth_consent_purpose_digest_selection_label,
			detail: m.auth_consent_purpose_digest_selection_detail,
		},
	] satisfies Item[],
	dataCollected: [
		{ id: "opened-items", label: m.auth_consent_data_opened_items },
	] satisfies Item[],
	choicesKept: [
		{
			id: "topic-preferences",
			label: m.auth_consent_kept_topic_preferences,
		},
		{ id: "saved-repos", label: m.auth_consent_kept_saved_repos },
	] satisfies Item[],
	choicesNote: m.auth_consent_kept_note,
	withoutConsent: m.auth_consent_without,
	withConsent: m.auth_consent_with,
	notAffected: [
		{
			id: "public-rankings",
			label: m.auth_consent_unaffected_public_rankings,
		},
		{ id: "default-feed", label: m.auth_consent_unaffected_default_feed },
		{ id: "public-digest", label: m.auth_consent_unaffected_public_digest },
	] satisfies Item[],
	withdraw: m.auth_consent_withdraw,
};

/**
 * "Without consent: your home ..." becomes a lead ("Without consent") and a body ("Your home
 * ..."), so a column or option that already names its side shows only the body.
 */
export function outcome(text: string): { lead: string | null; body: string } {
	const colon = text.indexOf(": ");
	if (colon < 1 || colon > 40) return { lead: null, body: text };
	const rest = text.slice(colon + 2);
	return {
		lead: text.slice(0, colon),
		body: rest.charAt(0).toLocaleUpperCase(getLocale()) + rest.slice(1),
	};
}
