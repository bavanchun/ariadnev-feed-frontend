import type { ComponentPropsWithRef } from "react";
import { cn } from "#/lib/cn";
import "./actions.css";

/** Buttons joined edge to edge, rounded only at the two ends. */
export function ButtonGroup({
	className,
	...props
}: ComponentPropsWithRef<"div">) {
	return <div {...props} className={cn("av-button-group", className)} />;
}
