import { buttonVariants } from "#/components/ui/actions";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import "./shell.css";

/** The first stop in the tab order: it moves focus to the main region. */
export function SkipLink() {
	return (
		<button
			type="button"
			className={cn(
				buttonVariants({ variant: "primary", size: "sm" }),
				"skip-link",
			)}
			onClick={() => document.getElementById("av-main")?.focus()}
		>
			{m.common_a11y_skip()}
		</button>
	);
}
