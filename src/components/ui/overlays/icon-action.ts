import { cn } from "#/lib/cn";
import { buttonVariants } from "../actions/button-variants";

/**
 * Classes for a square, icon-only button inside a layer (close, dismiss, copy). It is the shared
 * button recipe with the width of the control height and no horizontal padding, as the
 * design's icon button is; there is no second button style.
 */
export function iconActionClass(extra?: string) {
	return cn(
		buttonVariants({ variant: "ghost", size: "sm" }),
		"w-(--control-h-sm) px-0",
		extra,
	);
}
