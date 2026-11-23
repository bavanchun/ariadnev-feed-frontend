import type { CSSProperties } from "react";
import { Icon } from "#/components/icon/icon";
import { cn } from "#/lib/cn";
import { number } from "#/lib/format";
import "./chart.css";
import { meterRatio, meterTone } from "./meter-layout";

type MeterProps = {
	value: number;
	max?: number;
	/** Fractions of the maximum where the meter turns to warning and then to danger. */
	thresholds?: readonly [number, number];
	label?: string;
	format?: (value: number) => string;
};

/** A quota bar: the fill changes tone, and gains an icon, so the warning never rests on colour. */
export function Meter({
	value,
	max = 100,
	thresholds = [0.75, 0.9],
	label,
	format = (amount) => number(amount),
}: MeterProps) {
	const ratio = meterRatio(value, max);
	const tone = meterTone(ratio, thresholds);
	return (
		<div className={cn("meter", tone && `meter--${tone}`)}>
			{/* The native meter is what assistive technology reads; the drawn bar repeats it. */}
			<meter
				className="sr-only"
				min={0}
				max={max}
				value={value}
				aria-label={label}
				aria-valuetext={`${format(value)} / ${format(max)}`}
			/>
			<div className="meter__head" aria-hidden="true">
				<span className={cn("meter__label", tone && `meter__label--${tone}`)}>
					{tone ? (
						<span className="meter__tone">
							<Icon
								name={tone === "neg" ? "alert-circle" : "alert-triangle"}
								size={14}
							/>
						</span>
					) : null}
					{label}
				</span>
				<span className="meter__value">
					{format(value)} / {format(max)}
				</span>
			</div>
			<div className="meter__track" aria-hidden="true">
				<div
					className="meter__bar"
					style={{ "--value": ratio.toFixed(4) } as CSSProperties}
				/>
			</div>
		</div>
	);
}
