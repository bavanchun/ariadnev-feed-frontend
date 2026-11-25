import { readFileSync } from "node:fs";
import { License, LicenseException, SpdxExpression } from "@effected/spdx";

const [
	packagesPath,
	productionPath,
	library,
	standalone,
	denied,
	deniedLicences,
] = process.argv.slice(2);

const packages = JSON.parse(readFileSync(packagesPath, "utf8"));
const productionVersions = new Set(
	JSON.parse(readFileSync(productionPath, "utf8")),
);
const deniedNames = JSON.parse(denied).map((name) => name.toLowerCase());
const forbiddenLicences = new Set(
	JSON.parse(deniedLicences).map((term) => term.toLowerCase()),
);
const allowedByTier = {
	library: allowedTerms(library),
	standalone: allowedTerms(standalone),
};
const canonicalIdentifiers = new Map(
	[...License.catalog.keys(), ...LicenseException.catalog.keys()].map((id) => [
		id.toLowerCase(),
		id,
	]),
);

function allowedTerms(entries) {
	return new Set(
		JSON.parse(entries)
			.map((term) => term.toLowerCase())
			.filter((term) => !forbiddenLicences.has(term)),
	);
}

function licenceAllowed(expression, allowed) {
	switch (expression._tag) {
		case "And":
			return (
				licenceAllowed(expression.left, allowed) &&
				licenceAllowed(expression.right, allowed)
			);
		case "Or":
			return (
				licenceAllowed(expression.left, allowed) ||
				licenceAllowed(expression.right, allowed)
			);
		case "WithException":
			return (
				licenceAllowed(expression.license, allowed) &&
				!forbiddenLicences.has(expression.exception.toLowerCase()) &&
				allowed.has(expression.toString().toLowerCase())
			);
		case "License":
			return (
				!forbiddenLicences.has(expression.id.toLowerCase()) &&
				allowed.has(expression.toString().toLowerCase())
			);
		case "LicenseRef":
			return allowed.has(expression.toString().toLowerCase());
		default:
			return false;
	}
}

function checkLicence(licence, allowed) {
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
	return result._tag === "Success" && licenceAllowed(result.success, allowed);
}

for (const { name, licence, versions } of packages) {
	const packageVersion = `${name}@${versions.join(",")}`;
	const lowerName = name.toLowerCase();
	if (
		deniedNames.some((rule) =>
			rule.endsWith("*")
				? lowerName.startsWith(rule.slice(0, -1))
				: lowerName === rule,
		)
	) {
		console.log(`${packageVersion}: denied package name`);
	}

	for (const tier of ["library", "standalone"]) {
		const tierVersions = versions.filter(
			(version) =>
				productionVersions.has(`${name}@${version}`) === (tier === "library"),
		);
		if (
			tierVersions.length > 0 &&
			!checkLicence(licence, allowedByTier[tier])
		) {
			console.log(
				`${name}@${tierVersions.join(",")}: licence ${licence} is not on the ${tier} list`,
			);
		}
	}
}
