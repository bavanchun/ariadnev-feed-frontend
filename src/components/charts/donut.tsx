import { useState } from "react";
import { m } from "#/i18n/paraglide/messages.js";
import { number, percent } from "#/lib/format";
import { DataTable, Swatch } from "./chart-parts";
import { type PaletteIndex, paletteColour, seriesColour } from "./chart-series";
import { donutLayout } from "./donut-layout";
import { useChartEntrance } from "./use-chart-entrance";

export type DonutSegmentInput = {
	label: string;
	value: number;
	/** A palette index; the series order decides when it is left out. */
	colour?: PaletteIndex;
};

type DonutProps = {
	segments: readonly DonutSegmentInput[];
	size?: number;
	thickness?: number;
	/** The summary read by screen readers. */
	title?: string;
	/** The caption under the figure in the centre; "Total" when left out. */
	centerLabel?: string;
	/** Replaces the total in the centre. */
	centerValue?: string;
	format?: (value: number) => string;
};

/** A ring of arcs with a legend; hovering or focusing a legend row puts that share in the centre. */
export function Donut({
	segments,
	size = 168,
	thickness = 20,
	title,
	centerLabel,
	centerValue,
	format = (value) => number(value),
}: DonutProps) {
	const label = title ?? m.charts_label_default();
	const [focused, setFocused] = useState<number | null>(null);
	const entrance = useChartEntrance<HTMLElement>();
	const layout = donutLayout(
		segments.map((segment) => segment.value),
		size,
		thickness,
	);
	const colours = segments.map((segment, index) =>
		segment.colour === undefined
			? seriesColour(index)
			: paletteColour(segment.colour),
	);
	const picked = focused === null ? undefined : segments[focused];
	const middle = size / 2;

	return (
		<figure
			className="chart donut"
			ref={entrance.ref}
			data-entrance={entrance.state}
			style={{ margin: 0 }}
		>
			<div className="donut__figure" role="img" aria-label={label}>
				<svg
					viewBox={`0 0 ${size} ${size}`}
					width={size}
					height={size}
					aria-hidden="true"
					focusable="false"
				>
					<g transform={`rotate(-90 ${middle} ${middle})`}>
						<circle
							cx={middle}
							cy={middle}
							r={layout.radius}
							fill="none"
							style={{ stroke: "var(--surface-3)" }}
							strokeWidth={thickness}
						/>
						{layout.segments.map((segment, index) => (
							<circle
								key={segments[index]?.label}
								className="donut__seg"
								cx={middle}
								cy={middle}
								r={layout.radius}
								fill="none"
								strokeWidth={thickness}
								strokeDasharray={`${segment.length.toFixed(2)} ${(segment.circumference - segment.length).toFixed(2)}`}
								strokeDashoffset={segment.offset.toFixed(2)}
								style={{
									stroke: colours[index],
									opacity: focused === null || focused === index ? 1 : 0.3,
								}}
								onPointerEnter={() => setFocused(index)}
								onPointerLeave={() => setFocused(null)}
							/>
						))}
					</g>
				</svg>
				<div className="donut__center" aria-hidden="true">
					<span className="donut__value">
						{picked
							? percent(layout.segments[focused ?? 0]?.share ?? 0, {
									digits: 0,
								})
							: (centerValue ?? format(layout.total))}
					</span>
					<span className="donut__label">
						{picked?.label ?? centerLabel ?? m.charts_total()}
					</span>
				</div>
			</div>
			<ul className="donut__legend">
				{segments.map((segment, index) => (
					<li
						key={segment.label}
						className={
							focused !== null && focused !== index ? "is-dim" : undefined
						}
					>
						{/* A button so the keyboard reaches each share, as the pointer does. */}
						<button
							type="button"
							className="donut__row"
							onPointerEnter={() => setFocused(index)}
							onPointerLeave={() => setFocused(null)}
							onFocus={() => setFocused(index)}
							onBlur={() => setFocused(null)}
						>
							<Swatch colour={colours[index] ?? ""} />
							<span className="truncate min-w-0">{segment.label}</span>
							<span className="t-num t-secondary">{format(segment.value)}</span>
							<span className="t-num text-fg-3">
								{percent(layout.segments[index]?.share ?? 0, { digits: 0 })}
							</span>
						</button>
					</li>
				))}
			</ul>
			<DataTable
				caption={label}
				headers={[m.charts_point(), m.charts_value()]}
				rows={segments.map((segment) => [segment.label, format(segment.value)])}
			/>
		</figure>
	);
}
