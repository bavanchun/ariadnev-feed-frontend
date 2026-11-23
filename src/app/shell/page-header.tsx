import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "#/components/ui/display/breadcrumbs";
import { cn } from "#/lib/cn";
import "./shell.css";

/** The page frame every screen sits in: the content width and the gutters. */
export function Page({
	width,
	className,
	children,
	...props
}: ComponentPropsWithoutRef<"div"> & { width?: "wide" | "narrow" }) {
	return (
		<div
			{...props}
			className={cn(
				"page",
				width === "wide" && "page--wide",
				width === "narrow" && "page--narrow",
				className,
			)}
		>
			{children}
		</div>
	);
}

/**
 * The top of a screen: breadcrumbs, the title (the `h1` that receives focus after navigation),
 * an optional description, and the screen's actions at the right. Every screen uses it.
 */
export function PageHeader({
	title,
	description,
	actions,
	breadcrumbs,
}: {
	title: ReactNode;
	description?: ReactNode;
	actions?: ReactNode;
	breadcrumbs?: Crumb[];
}) {
	return (
		<>
			{breadcrumbs?.length ? (
				<div className="page-breadcrumbs">
					<Breadcrumbs items={breadcrumbs} />
				</div>
			) : null}
			<header className="page-header">
				<div className="page-header__text">
					<h1 className="t-h1" tabIndex={-1}>
						{title}
					</h1>
					{description ? <p className="t-lead">{description}</p> : null}
				</div>
				{actions ? <div className="page-header__actions">{actions}</div> : null}
			</header>
		</>
	);
}
