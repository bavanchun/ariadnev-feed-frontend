import { Progress as BaseProgress } from "@base-ui/react/progress";
import { cn } from "#/lib/cn";
import "./display.css";

type ProgressProps = {
	/** Percent from 0 to 100, or null while the amount is unknown. */
	value: number | null;
	label: string;
	tone?: "pos" | "warn" | "neg";
	size?: "md" | "lg";
	className?: string;
};

/**
 * A bar. Determinate bars move by `transform` over `--dur-3`, never by width; the
 * indeterminate bar loops while it waits and stops under reduced motion.
 */
export function Progress({
	value,
	label,
	tone,
	size = "md",
	className,
}: ProgressProps) {
	const known = value !== null;
	return (
		<BaseProgress.Root
			value={value}
			aria-label={label}
			className={cn(
				"progress",
				tone && `progress--${tone}`,
				size === "lg" && "progress--lg",
				!known && "progress--indeterminate",
				className,
			)}
			style={known ? { ["--value" as string]: value / 100 } : undefined}
		>
			<BaseProgress.Indicator
				className="progress__bar"
				style={known ? { width: "100%" } : undefined}
			/>
		</BaseProgress.Root>
	);
}
