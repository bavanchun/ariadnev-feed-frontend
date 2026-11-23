import type { ReactNode } from "react";
import { SkipLink } from "../shell/skip-link";
import "../shell/shell.css";
import "../transitions/transitions.css";

/** The frame without chrome: landing, sign-in and the other flow screens bring their own. */
export function BareFrame({ children }: { children: ReactNode }) {
	return (
		<div className="app app--bare">
			<SkipLink />
			<main id="av-main" className="main main--bare" tabIndex={-1}>
				<div className="screen-host">{children}</div>
			</main>
		</div>
	);
}
