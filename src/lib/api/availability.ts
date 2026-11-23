import { FEATURE_NAMES, FEATURES, type Feature } from "./features";
import { type HalResource, hasLink } from "./hal";

export type FeatureState = "available" | "unavailable" | "unreachable";

export type Availability = Record<Feature, FeatureState>;

/** What the server learned about sign-in besides the root links. */
export type SignInReadiness = {
	/** OIDC_ISSUER and OIDC_CLIENT_ID are both set. */
	configured: boolean;
	/** The discovery document answered. */
	discoveryAnswering: boolean;
};

function everyFeature(state: FeatureState): Availability {
	return Object.fromEntries(
		FEATURE_NAMES.map((feature) => [feature, state]),
	) as Availability;
}

/** The API is not configured: nothing can be reached, so nothing is available. */
export const allUnavailable = (): Availability => everyFeature("unavailable");

/** The API did not answer: the state of every feature is unknown. */
export const allUnreachable = (): Availability => everyFeature("unreachable");

/** Availability from a root document: a feature is on when its relation is a link in it. */
export function availabilityFromRoot(
	root: HalResource,
	signIn: SignInReadiness,
): Availability {
	const result = allUnavailable();
	for (const feature of FEATURE_NAMES) {
		if (hasLink(root, FEATURES[feature].relation))
			result[feature] = "available";
	}
	if (!signIn.configured || !signIn.discoveryAnswering)
		result.signIn = "unavailable";
	return result;
}
