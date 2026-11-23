import { m } from "#/i18n/paraglide/messages.js";
import type { KitScreenEntry } from "../../kit-screens/types";
import { ErrorContent } from "../error-screen";

// A failure with a stack, so the technical details are present as they are in the design.
function sampleError(): Error {
	const error = new Error("Sample render error");
	error.stack =
		"Error: Sample render error\n    at SampleScreen (sample.tsx:12:9)";
	return error;
}

export const kitScreen: KitScreenEntry = {
	id: "error",
	area: "shell",
	order: 30,
	titleKey: m.common_sx_err_title,
	prototypeHash: "shell-render-failure-probe",
	prototypeRole: "guest",
	layout: "bare",
	Screen: () => (
		<ErrorContent
			error={sampleError()}
			pathname="#shell-render-failure-probe"
		/>
	),
};
