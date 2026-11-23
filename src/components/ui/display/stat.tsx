import type { ReactNode } from "react";
import { cn } from "#/lib/cn";
import { number } from "#/lib/format";
import { CountUp } from "./count-up";
import { Delta } from "./delta";
import "./display.css";

type StatProps = {
	label: string;
	value: number | string;
	/** Formats a numeric value; the default is a plain number in the locale. */
	format?: (value: number) => string;
	/** Count to a new value when it changes after the first paint. */
	live?: boolean;
	delta?: number;
	deltaFormat?: (value: number) => string;
	deltaAsPercent?: boolean;
	meta?: string;
	size?: "sm" | "md";
	/** A sparkline or other small chart, drawn after the figure. */
	chart?: ReactNode;
};

/** A labelled figure with an optional change, a note and a chart slot. */
export function Stat({
	label,
	value,
	format = (n) => number(n),
	live,
	delta,
	deltaFormat,
	deltaAsPercent,
	meta,
	size = "md",
	chart,
}: StatProps) {
	return (
		<div className={cn("stat", size === "sm" && "stat--sm")}>
			<span className="stat__label">{label}</span>
			<div className="stat__row">
				<span className="stat__value">
					{typeof value === "number" ? (
						live ? (
							<CountUp value={value} format={format} />
						) : (
							format(value)
						)
					) : (
						value
					)}
				</span>
				{delta !== undefined ? (
					<Delta
						value={delta}
						format={deltaFormat}
						asPercent={deltaAsPercent}
					/>
				) : null}
			</div>
			{meta ? <span className="stat__meta">{meta}</span> : null}
			{chart}
		</div>
	);
}
