import { forbiddenPath, isForbiddenError } from "../access";
import { ErrorScreen } from "./error-screen";
import { ForbiddenScreen } from "./forbidden-screen";

/** What a route shows when it fails: the 403 screen for a forbidden page, the error screen for the rest. */
export function RouteError({
	error,
	reset,
}: {
	error: unknown;
	reset?: () => void;
}) {
	return isForbiddenError(error) ? (
		<ForbiddenScreen path={forbiddenPath(error)} />
	) : (
		<ErrorScreen error={error} reset={reset} />
	);
}
