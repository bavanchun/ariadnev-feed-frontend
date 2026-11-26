import { ErrorContent } from "#/app/system-screens/error-screen";
import { ForbiddenContent } from "#/app/system-screens/forbidden-screen";
import { NotFoundContent } from "#/app/system-screens/not-found-screen";
import { Card } from "#/components/ui/display/card";
import { m } from "#/i18n/paraglide/messages.js";
import { KitSub } from "../kit-layout";
import type { KitSection } from "../registry";

// A sample failure with a stack, so the technical details of the error screen are shown.
function sampleError(): Error {
	const error = new Error("Sample render error");
	error.stack =
		"Error: Sample render error\n    at SampleScreen (sample.tsx:12:9)";
	return error;
}

function ShellSystem() {
	return (
		<div className="ks-stack">
			<KitSub title={m.common_kit_shell_not_found()}>
				<Card pad>
					<div data-sample="not-found">
						<NotFoundContent pathname="/khong-ton-tai" embedded />
					</div>
				</Card>
			</KitSub>
			<KitSub title={m.common_kit_shell_forbidden()}>
				<Card pad>
					<div data-sample="forbidden">
						<ForbiddenContent path="/admin" embedded />
					</div>
				</Card>
			</KitSub>
			<KitSub title={m.common_kit_shell_error()}>
				<Card pad>
					<div data-sample="error">
						<ErrorContent error={sampleError()} pathname="/sample" embedded />
					</div>
				</Card>
			</KitSub>
		</div>
	);
}

export const kitSection: KitSection = {
	id: "shell-system",
	order: 120,
	titleKey: m.common_kit_shell_title,
	descKey: m.common_kit_shell_desc,
	Section: ShellSystem,
};
