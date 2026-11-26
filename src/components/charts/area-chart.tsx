import {
	type KeyboardEvent,
	type PointerEvent,
	type ReactNode,
	useId,
	useRef,
} from "react";
import { m } from "#/i18n/paraglide/messages.js";
import { compact, number } from "#/lib/format";
import { areaLayout } from "./area-layout";
import { nearestIndex, tipLeft } from "./chart-geometry";
import {
	DataTable,
	Legend,
	Tip,
	TipRow,
	withKeyboardHint,
} from "./chart-parts";
import { dashPattern, resolveSeries, type SeriesInput } from "./chart-series";
import { useActivePoint } from "./use-active-point";
import { useChartEntrance } from "./use-chart-entrance";
import { useChartSize } from "./use-chart-size";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect";

export type AreaRow = {
	name: string;
	colour: string;
	dash: boolean;
	value: number;
	text: string;
};

type AreaChartProps = {
	series: readonly SeriesInput[];
	/** One label per point; the position number is used when left out. */
	xLabels?: readonly string[];
	yTicks?: number;
	height?: number;
	/** The summary read by screen readers. */
	title?: string;
	formatY?: (value: number) => string;
	formatValue?: (value: number) => string;
	/** Replaces the tooltip rows. */
	tooltip?: (index: number, rows: AreaRow[]) => ReactNode;
	crosshair?: boolean;
	zeroBased?: boolean;
	/** The soft fill under each line; on by default for zero-based charts. */
	fill?: boolean;
	legend?: boolean;
	/** Names at the line ends when there is room beside the plot. */
	directLabels?: boolean;
	/** The width drawn on the server, before the real width is measured. */
	defaultWidth?: number;
};

/** One or more series as lines over soft fills, with a crosshair for pointer and keyboard. */
export function AreaChart({
	series: input,
	xLabels,
	yTicks = 4,
	height = 240,
	title,
	formatY = compact,
	formatValue = (value) => number(value),
	tooltip,
	crosshair = true,
	zeroBased = true,
	fill,
	legend,
	directLabels = true,
	defaultWidth = 640,
}: AreaChartProps) {
	const series = resolveSeries(input);
	const count = series[0]?.values.length ?? 0;
	const label = title ?? m.charts_label_default();
	const xLabel = (index: number) =>
		xLabels ? String(xLabels[index] ?? "") : number(index + 1);
	const gradientBase = useId().replace(/:/g, "");
	const { ref: plotRef, width } = useChartSize<HTMLDivElement>(defaultWidth);
	const entrance = useChartEntrance<HTMLElement>();
	const { active, current, show, hide } = useActivePoint(count);
	const tipRef = useRef<HTMLDivElement>(null);

	const layout = areaLayout(series, {
		width,
		height,
		yTicks,
		zeroBased,
		directLabels,
		formatY,
	});
	const rows = (index: number): AreaRow[] =>
		series.map((item) => ({
			name: item.name,
			colour: item.colour,
			dash: item.dash,
			value: item.values[index] ?? 0,
			text: formatValue(item.values[index] ?? 0),
		}));
	const showFill = fill !== false && (zeroBased || fill === true);
	const showLegend = legend ?? series.length > 1;
	const { margin, plotWidth, plotHeight } = layout;

	// The tooltip follows the point with no easing and stays inside the plot.
	useIsomorphicLayoutEffect(() => {
		const tip = tipRef.current;
		if (!tip || active < 0) return;
		const left = tipLeft(
			layout.x(active),
			tip.offsetWidth || 160,
			layout.width,
		);
		tip.style.transform = `translate(${left}px,${margin.t}px)`;
	}, [active, layout.width, layout.height]);

	const fromPointer = (event: PointerEvent<HTMLDivElement>) =>
		nearestIndex(
			event.clientX - event.currentTarget.getBoundingClientRect().left,
			margin.l,
			plotWidth,
			count,
		);
	const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		let index = current.current < 0 ? count - 1 : current.current;
		if (event.key === "ArrowRight") index++;
		else if (event.key === "ArrowLeft") index--;
		else if (event.key === "Home") index = 0;
		else if (event.key === "End") index = count - 1;
		else if (event.key === "Escape") {
			hide();
			return;
		} else return;
		event.preventDefault();
		show(index);
	};

	// A screen reader announces the point the slider is on through its value text.
	const pointIndex = active >= 0 ? active : count - 1;
	const pointText =
		count > 0
			? `${xLabel(pointIndex)}: ${rows(pointIndex)
					.map((row) => `${row.name} ${row.text}`)
					.join(", ")}`
			: "";
	const tipRows = active >= 0 ? rows(active) : [];
	const custom = active >= 0 && tooltip ? tooltip(active, tipRows) : null;
	const crossX = active >= 0 ? layout.x(active) : 0;

	const plot = (
		<>
			<svg
				viewBox={`0 0 ${layout.width} ${layout.height}`}
				width={layout.width}
				height={layout.height}
				preserveAspectRatio="xMinYMin meet"
				aria-hidden="true"
				focusable="false"
			>
				<defs>
					{series.map((item, index) => (
						<linearGradient
							key={item.name}
							id={`${gradientBase}-${index}`}
							x1="0"
							y1="0"
							x2="0"
							y2="1"
						>
							<stop
								offset="0"
								style={{
									stopColor: item.colour,
									stopOpacity: series.length > 1 ? 0.12 : 0.22,
								}}
							/>
							<stop
								offset="1"
								style={{ stopColor: item.colour, stopOpacity: 0 }}
							/>
						</linearGradient>
					))}
				</defs>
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
				{layout.xLabels.map((item) => (
					<text
						key={item.index}
						x={item.x}
						y={layout.height - 8}
						textAnchor={item.anchor}
					>
						{xLabel(item.index)}
					</text>
				))}
				<g className="chart__draw">
					{showFill
						? series.map((item, index) => (
								<path
									key={item.name}
									d={layout.fills[index]}
									fill={`url(#${gradientBase}-${index})`}
								/>
							))
						: null}
					{series.map((item, index) => (
						<path
							key={item.name}
							className="chart__line"
							d={layout.lines[index]}
							style={{
								stroke: item.colour,
								strokeDasharray: item.dash ? dashPattern : undefined,
							}}
						/>
					))}
				</g>
				{layout.direct.map((item) => (
					<text
						key={item.name}
						x={margin.l + plotWidth + 10}
						y={item.y + 4}
						className="chart__direct"
					>
						{item.name}
					</text>
				))}
				<g style={{ opacity: active >= 0 ? 1 : 0 }}>
					<line
						className="chart__cross"
						x1={crossX}
						x2={crossX}
						y1={margin.t}
						y2={margin.t + plotHeight}
					/>
					{series.map((item) => (
						<circle
							key={item.name}
							r={4.5}
							className="chart__marker"
							cx={crossX}
							cy={active >= 0 ? layout.y(item.values[active] ?? 0) : 0}
							style={{ fill: item.colour }}
						/>
					))}
				</g>
			</svg>
			{crosshair ? (
				<Tip
					tipRef={tipRef}
					on={active >= 0}
					title={active >= 0 ? xLabel(active) : ""}
				>
					{custom ??
						tipRows.map((row) => (
							<TipRow
								key={row.name}
								name={row.name}
								value={row.text}
								colour={row.colour}
								dash={row.dash}
							/>
						))}
				</Tip>
			) : null}
		</>
	);

	return (
		<figure
			className="chart"
			ref={entrance.ref}
			data-entrance={entrance.state}
			style={{ margin: 0 }}
		>
			{showLegend ? <Legend series={series} /> : null}
			{crosshair ? (
				<div
					className="chart__plot"
					ref={plotRef}
					style={{ height }}
					role="slider"
					aria-label={withKeyboardHint(label)}
					aria-orientation="horizontal"
					aria-valuemin={0}
					aria-valuemax={Math.max(0, count - 1)}
					aria-valuenow={Math.max(0, pointIndex)}
					aria-valuetext={pointText}
					tabIndex={0}
					onPointerMove={(event) => show(fromPointer(event))}
					onPointerDown={(event) => show(fromPointer(event))}
					onPointerLeave={(event) => {
						if (document.activeElement !== event.currentTarget) hide();
					}}
					onFocus={() =>
						show(current.current >= 0 ? current.current : count - 1)
					}
					onBlur={hide}
					onKeyDown={onKeyDown}
				>
					{plot}
				</div>
			) : (
				<div
					className="chart__plot"
					ref={plotRef}
					style={{ height }}
					role="img"
					aria-label={label}
				>
					{plot}
				</div>
			)}
			<DataTable
				caption={label}
				headers={[m.charts_point(), ...series.map((item) => item.name)]}
				rows={Array.from({ length: count }, (_, index) => [
					xLabel(index),
					...series.map((item) => formatValue(item.values[index] ?? 0)),
				])}
			/>
		</figure>
	);
}
