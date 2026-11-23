import { type CSSProperties, useRef, useState } from "react";
import { m } from "#/i18n/paraglide/messages.js";
import { compact, number } from "#/lib/format";
import { barLayout } from "./bar-layout";
import { tipCentred } from "./chart-geometry";
import { DataTable, Tip, TipRow } from "./chart-parts";
import { type PaletteIndex, paletteColour } from "./chart-series";
import { useChartEntrance } from "./use-chart-entrance";
import { useChartSize } from "./use-chart-size";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect";

export type BarDatum = {
	label: string;
	value: number;
	/** A palette index; cyan unless told otherwise. */
	colour?: PaletteIndex;
};

type BarChartProps = {
	data: readonly BarDatum[];
	orientation?: "horizontal" | "vertical";
	/** The height of a vertical chart. */
	height?: number;
	/** The value a full bar stands for; the largest value when left out. */
	max?: number;
	/** The summary read by screen readers. */
	title?: string;
	format?: (value: number) => string;
	yTicks?: number;
	/** The width drawn on the server, before the real width is measured. */
	defaultWidth?: number;
};

/** Bars from a baseline: a list of labelled rows, or columns with an axis and a tooltip. */
export function BarChart({
	data,
	orientation = "horizontal",
	height = 220,
	max,
	title,
	format = (value) => number(value),
	yTicks = 4,
	defaultWidth = 560,
}: BarChartProps) {
	const label = title ?? m.charts_label_default();
	const top = max ?? Math.max(1, ...data.map((item) => item.value));
	const entrance = useChartEntrance<HTMLElement>();
	const table = (
		<DataTable
			caption={label}
			headers={[m.charts_point(), m.charts_value()]}
			rows={data.map((item) => [item.label, format(item.value)])}
		/>
	);

	if (orientation === "horizontal") {
		return (
			<figure
				className="chart"
				ref={entrance.ref}
				data-entrance={entrance.state}
				style={{ margin: 0 }}
			>
				<div className="hbars" role="img" aria-label={label}>
					{data.map((item) => (
						<div className="hbar" key={item.label} aria-hidden="true">
							<span className="hbar__label" title={item.label}>
								{item.label}
							</span>
							<span className="hbar__track">
								<span
									className="hbar__fill"
									style={
										{
											width: `${((item.value / top) * 100).toFixed(2)}%`,
											...(item.colour === undefined
												? {}
												: { "--cc": paletteColour(item.colour) }),
										} as CSSProperties
									}
								/>
							</span>
							<span className="hbar__value">{format(item.value)}</span>
						</div>
					))}
				</div>
				{table}
			</figure>
		);
	}

	return (
		<VerticalBars
			data={data}
			height={height}
			top={top}
			label={label}
			format={format}
			yTicks={yTicks}
			defaultWidth={defaultWidth}
			entrance={entrance}
			table={table}
		/>
	);
}

function VerticalBars({
	data,
	height,
	top,
	label,
	format,
	yTicks,
	defaultWidth,
	entrance,
	table,
}: {
	data: readonly BarDatum[];
	height: number;
	top: number;
	label: string;
	format: (value: number) => string;
	yTicks: number;
	defaultWidth: number;
	entrance: ReturnType<typeof useChartEntrance<HTMLElement>>;
	table: React.ReactNode;
}) {
	const { ref: plotRef, width } = useChartSize<HTMLDivElement>(defaultWidth);
	const [active, setActive] = useState(-1);
	const tipRef = useRef<HTMLDivElement>(null);
	const layout = barLayout(
		data.map((item) => item.value),
		{ width, height, max: top, yTicks, formatY: compact },
	);
	const { margin, plotWidth } = layout;
	const shown = active >= 0 ? data[active] : undefined;
	const bar = active >= 0 ? layout.bars[active] : undefined;

	useIsomorphicLayoutEffect(() => {
		const tip = tipRef.current;
		if (!tip || !bar) return;
		const left = tipCentred(bar.centre, tip.offsetWidth || 100, width);
		tip.style.transform = `translate(${left}px,${Math.max(0, bar.top - 52)}px)`;
	}, [active, width, height]);

	return (
		<figure
			className="chart"
			ref={entrance.ref}
			data-entrance={entrance.state}
			style={{ margin: 0 }}
		>
			<div
				className="chart__plot"
				ref={plotRef}
				style={{ height }}
				role="img"
				aria-label={label}
			>
				<svg
					viewBox={`0 0 ${width} ${height}`}
					width={width}
					height={height}
					preserveAspectRatio="xMinYMin meet"
					aria-hidden="true"
					focusable="false"
				>
					{layout.ticks.map((tick) => (
						<g key={tick.y}>
							<line
								className={tick.axis ? "chart__axis" : "chart__grid"}
								x1={margin.l}
								x2={margin.l + plotWidth}
								y1={tick.y}
								y2={tick.y}
							/>
							<text
								x={margin.l - 8}
								y={tick.y + 4}
								textAnchor="end"
								className="chart__num"
							>
								{tick.label}
							</text>
						</g>
					))}
					{data.map((item, index) => {
						const geometry = layout.bars[index];
						if (!geometry) return null;
						return (
							<g key={item.label}>
								<path
									className="chart__bar"
									d={geometry.path}
									style={{
										fill: paletteColour(item.colour ?? 1),
									}}
								/>
								{/* The band is the pointer target of the bar; keys reach the data through the table. */}
								<rect
									x={geometry.band.x}
									y={margin.t}
									width={geometry.band.width}
									height={layout.plotHeight}
									fill="transparent"
									onPointerEnter={() => setActive(index)}
									onPointerLeave={() => setActive(-1)}
								/>
								{layout.labelled.includes(index) ? (
									<text x={geometry.centre} y={height - 8} textAnchor="middle">
										{item.label}
									</text>
								) : null}
							</g>
						);
					})}
				</svg>
				<Tip tipRef={tipRef} on={active >= 0} title={shown?.label ?? ""}>
					{shown ? <TipRow value={format(shown.value)} /> : null}
				</Tip>
			</div>
			{table}
		</figure>
	);
}
