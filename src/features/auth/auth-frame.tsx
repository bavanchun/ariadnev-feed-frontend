import type { ReactNode } from "react";
import { WayInHeader } from "#/features/landing/way-in-header";
import "./auth.css";

/** The page of a sign-in or flow screen: the header, then the column (and an aside on wide screens). */
export function AuthFrame({
	actions,
	aside,
	children,
}: {
	actions?: ReactNode;
	aside?: ReactNode;
	children: ReactNode;
}) {
	return (
		<div className="au">
			<WayInHeader actions={actions} />
			<div className={aside ? "au-body au-body--aside" : "au-body"}>
				<div className="au-main">
					<div className="au-col">{children}</div>
				</div>
				{aside}
			</div>
		</div>
	);
}

export function AuthHead({
	title,
	sub,
}: {
	title: string;
	sub?: string | null;
}) {
	return (
		<div className="au-head">
			<h1 className="au-h1" tabIndex={-1}>
				{title}
			</h1>
			{sub ? <p className="au-sub">{sub}</p> : null}
		</div>
	);
}
