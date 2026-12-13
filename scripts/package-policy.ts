import { License, LicenseException, SpdxExpression } from "@effected/spdx";

// The rules behind scripts/check-packages.sh, kept free of I/O so they can be
// called in-process. Node runs this file directly by stripping its types, so it
// uses only erasable TypeScript syntax.

export interface PackageRecord {
	name: string;
	licence: string;
	versions: string[];
}

export interface PolicyLists {
	/** Entries of the [library] section of licences-allowed.txt. */
	library: string[];
	/** Entries of the [standalone] section of licences-allowed.txt. */
	standalone: string[];
	/** Entries of the [npm] section of packages-denied.txt; a trailing `*` matches a prefix. */
	deniedNames: string[];
	/** Every entry of licences-denied.txt. */
	deniedLicences: string[];
}

const canonicalIdentifiers = new Map(
	[...License.catalog.keys(), ...LicenseException.catalog.keys()].map((id) => [
		id.toLowerCase(),
		id,
	]),
);

function licenceAllowed(
	expression: SpdxExpression,
	allowed: Set<string>,
	forbidden: Set<string>,
): boolean {
	switch (expression._tag) {
		case "And":
			return (
				licenceAllowed(expression.left, allowed, forbidden) &&
				licenceAllowed(expression.right, allowed, forbidden)
			);
		case "Or":
			return (
				licenceAllowed(expression.left, allowed, forbidden) ||
				licenceAllowed(expression.right, allowed, forbidden)
			);
		case "WithException":
			return (
				licenceAllowed(expression.license, allowed, forbidden) &&
				!forbidden.has(expression.exception.toLowerCase()) &&
				allowed.has(expression.toString().toLowerCase())
			);
		case "License":
			return (
				!forbidden.has(expression.id.toLowerCase()) &&
				allowed.has(expression.toString().toLowerCase())
			);
		case "LicenseRef":
			return allowed.has(expression.toString().toLowerCase());
		default:
			return false;
	}
}

function checkLicence(
	licence: string,
	allowed: Set<string>,
	forbidden: Set<string>,
): boolean {
	// SPDX identifiers are case-insensitive. The operators are uppercase.
	const tokens = licence.split(/[\s()]+/);
	if (
		/\+(?=[^\s)])/.test(licence) ||
		tokens.some(
			(token) =>
				/^(AND|OR|WITH)$/i.test(token) && token !== token.toUpperCase(),
		)
	) {
		return false;
	}
	const canonicalExpression = licence
		.replaceAll("\t", " ")
		.replace(
			/[A-Za-z0-9.-]+/g,
			(id) => canonicalIdentifiers.get(id.toLowerCase()) ?? id,
		);
	// Parse every alternative before OR can select one.
	const result = SpdxExpression.parseResult(canonicalExpression);
	return (
		result._tag === "Success" &&
		licenceAllowed(result.success, allowed, forbidden)
	);
}

/**
 * Returns one line per violation. A version reachable from production
 * dependencies (listed in `productionVersions` as `name@version`) is held to the
 * library tier; every other version to the standalone tier.
 */
export function findViolations(
	packages: readonly PackageRecord[],
	productionVersions: ReadonlySet<string>,
	lists: PolicyLists,
): string[] {
	const forbidden = new Set(
		lists.deniedLicences.map((term) => term.toLowerCase()),
	);
	const allowedTerms = (entries: string[]) =>
		new Set(
			entries
				.map((term) => term.toLowerCase())
				.filter((term) => !forbidden.has(term)),
		);
	const allowedByTier = {
		library: allowedTerms(lists.library),
		standalone: allowedTerms(lists.standalone),
	};
	const deniedNames = lists.deniedNames.map((name) => name.toLowerCase());
	const violations: string[] = [];

	for (const { name, licence, versions } of packages) {
		const lowerName = name.toLowerCase();
		if (
			deniedNames.some((rule) =>
				rule.endsWith("*")
					? lowerName.startsWith(rule.slice(0, -1))
					: lowerName === rule,
			)
		) {
			violations.push(`${name}@${versions.join(",")}: denied package name`);
		}

		for (const tier of ["library", "standalone"] as const) {
			const tierVersions = versions.filter(
				(version) =>
					productionVersions.has(`${name}@${version}`) === (tier === "library"),
			);
			if (
				tierVersions.length > 0 &&
				!checkLicence(licence, allowedByTier[tier], forbidden)
			) {
				violations.push(
					`${name}@${tierVersions.join(",")}: licence ${licence} is not on the ${tier} list`,
				);
			}
		}
	}
	return violations;
}
