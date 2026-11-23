import { buttonVariants } from "#/components/ui/actions/button-variants";
import { cn } from "#/lib/cn";

/** The square ghost button the prototype puts in a code block or a pager: a small icon button. */
export const iconActionClass = cn(
	buttonVariants({ variant: "ghost", size: "sm" }),
	"w-(--control-h-sm) px-0",
);
