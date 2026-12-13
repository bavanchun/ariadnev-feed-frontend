import { readFileSync } from "node:fs";
import { findViolations } from "./package-policy.ts";

const [
	packagesPath,
	productionPath,
	library,
	standalone,
	denied,
	deniedLicences,
] = process.argv.slice(2);

const violations = findViolations(
	JSON.parse(readFileSync(packagesPath, "utf8")),
	new Set(JSON.parse(readFileSync(productionPath, "utf8"))),
	{
		library: JSON.parse(library),
		standalone: JSON.parse(standalone),
		deniedNames: JSON.parse(denied),
		deniedLicences: JSON.parse(deniedLicences),
	},
);
for (const violation of violations) {
	console.log(violation);
}
