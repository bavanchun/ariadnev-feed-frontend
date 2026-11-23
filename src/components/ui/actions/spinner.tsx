import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import "./actions.css";

type SpinnerProps = {
	/** `current` draws the ring in the surrounding text colour, for use inside a button. */
	tone?: "brand" | "current";
	/** A spinner that stands alone announces itself; one inside a labelled control does not. */
	standalone?: boolean;
	className?: string;
};

/** The waiting ring: 700 ms linear turn, still under reduced motion. */
export function Spinner({
	tone = "brand",
	standalone = false,
	className,
}: SpinnerProps) {
	return (
		<span
			className={cn(
				"av-spinner",
				tone === "current" && "av-spinner--current",
				className,
			)}
			{...(standalone
				? { role: "status", "aria-label": m.ui_inputs_loading() }
				: { "aria-hidden": true })}
		/>
	);
}
