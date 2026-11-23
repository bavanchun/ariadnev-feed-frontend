import { Icon } from "#/components/icon/icon";
import { buttonVariants } from "#/components/ui/actions/button-variants";
import { m } from "#/i18n/paraglide/messages.js";
import { EmptyState, type StateSize } from "./empty-state";

/** The parts of an RFC 9457 Problem Details object a screen can show. */
export type ProblemDetails = {
	title?: string;
	detail?: string;
	status?: number;
};

type Copy = { title: string; text: string };

function explain(
	problem: ProblemDetails | undefined,
	unreachable: boolean,
): Copy {
	if (unreachable) {
		return {
			title: m.ui_display_error_unreachable_title(),
			text: m.ui_display_error_unreachable_text(),
		};
	}
	const status = problem?.status;
	if (status === 401 || status === 403) {
		return {
			title: m.ui_display_error_forbidden_title(),
			text: m.ui_display_error_forbidden_text(),
		};
	}
	if (status === 404) {
		return {
			title: m.ui_display_error_missing_title(),
			text: m.ui_display_error_missing_text(),
		};
	}
	if (status === 429) {
		return {
			title: m.ui_display_error_busy_title(),
			text: m.ui_display_error_busy_text(),
		};
	}
	if (status !== undefined && status >= 500) {
		return {
			title: m.ui_display_error_server_title(),
			text: m.ui_display_error_server_text(),
		};
	}
	return {
		title: problem?.title || m.ui_display_error_generic_title(),
		text: problem?.detail || m.ui_display_error_generic_text(),
	};
}

/**
 * Why a request failed, in the reader's language. A Problem Details object maps by status to a
 * title and a line; `unreachable` (a network error, no response at all) says the service could
 * not be reached. Retry runs `onRetry`.
 */
export function ErrorState({
	problem,
	unreachable = false,
	onRetry,
	size = "page",
}: {
	problem?: ProblemDetails;
	unreachable?: boolean;
	onRetry?: () => void;
	size?: StateSize;
}) {
	const copy = explain(problem, unreachable);
	return (
		<EmptyState
			icon={unreachable ? "alert-triangle" : "alert-circle"}
			size={size}
			title={copy.title}
			text={copy.text}
			actions={
				onRetry ? (
					<button
						type="button"
						className={buttonVariants({ variant: "primary" })}
						onClick={onRetry}
					>
						<Icon name="refresh" size={16} />
						<span>{m.ui_display_error_retry()}</span>
					</button>
				) : undefined
			}
		/>
	);
}
