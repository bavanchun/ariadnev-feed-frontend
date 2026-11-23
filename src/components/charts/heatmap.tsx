import { type KeyboardEvent, type PointerEvent, useRef } from "react";
import { m } from "#/i18n/paraglide/messages.js";
import { date, number } from "#/lib/format";
import { tipCentred } from "./chart-geometry";
import { DataTable, Tip, TipRow, withKeyboardHint } from "./chart-parts";
import { type PaletteIndex, paletteColour } from "./chart-series";
import {
	heatmapKeyIndex,
	heatmapLayout,
	heatmapLevel,
	heatmapOpacity,
} from "./heatmap-layout";
import { useActivePoint } from "./use-active-point";
import { useChartSize } from "./use-chart-size";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect";

type HeatmapProps = {
	values: readonly number[];
	/** The day of the first value: `YYYY-MM-DD`, or an instant read in Asia/Ho_Chi_Minh. */
	start: string | number | Date;
	/** A palette index; cyan unless told otherwise. */
	colour?: PaletteIndex;
	/** The summary read by screen readers. */
	title?: string;
	format?: (value: number) => string;
	/** The width drawn on the server, before the real width is measured. */
	defaultWidth?: number;
};

/** A calendar of days as weeks by weekday, shaded by quartile; arrow keys step through the days. */
export function Heatmap({
	values,
	start,
	colour = 1,
	title,
	format = (value) => number(value),
	defaultWidth = 720,
}: HeatmapProps) {
	const label = title ?? m.charts_label_default();
	const count = values.length;
	const css = paletteColour(colour);
	const { ref: plotRef, width } = useChartSize<HTMLDivElement>(defaultWidth);
	const { active, current, show, hide } = useActivePoint(count);
	const tipRef = useRef<HTMLDivElement>(null);
	const layout = heatmapLayout(count, start, width);
	const level = heatmapLevel(values);
	const dayText = (index: number) => date(layout.dayAt(index), "medium");

	useIsomorphicLayoutEffect(() => {
		const tip = tipRef.current;
		if (!tip || active < 0) return;
		const spot = layout.cellAt(active);
		const left = tipCentred(spot.x, tip.offsetWidth || 120, layout.width);
		tip.style.transform = `translate(${left}px,${Math.max(0, spot.y - 56)}px)`;
	}, [active, layout.width, layout.cell]);

	const months: { column: number; text: string }[] = [];
	let lastMonth = -1;
	let lastColumn = -10;
	for (let column = 0; column < layout.weeks; column++) {
		const first = layout.dayAt(Math.max(0, column * 7 - layout.offset));
		const month = new Date(first).getUTCMonth();
		if (month !== lastMonth && column - lastColumn >= 3) {
			months.push({ column, text: date(first, "monthName") });
			lastMonth = month;
			lastColumn = column;
		} else if (month !== lastMonth) lastMonth = month;
	}
	const weekdays = [0, 2, 4].map((row) => ({
		row,
		// 23 November 2026 is a Monday, so rows 0, 2 and 4 read Mon, Wed and Fri.
		text: date(Date.UTC(2026, 10, 23 + row), "weekday"),
	}));

	const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (event.key === "Escape") {
			hide();
			return;
		}
		const index = heatmapKeyIndex(
			event.key,
			current.current < 0 ? count - 1 : current.current,
			count,
		);
		if (index === null) return;
		event.preventDefault();
		show(index);
	};
	const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
		const index = (event.target as SVGElement).getAttribute?.("data-i");
		if (index !== null && index !== undefined) show(Number(index));
	};
	const pointIndex = active >= 0 ? active : count - 1;
	const marker = active >= 0 ? layout.cellAt(active) : { x: 0, y: 0 };

	return (
		<figure className="chart" style={{ margin: 0 }}>
			<div
				className="chart__plot chart__plot--auto"
				ref={plotRef}
				role="slider"
				aria-label={withKeyboardHint(label)}
				aria-orientation="horizontal"
				aria-valuemin={0}
				aria-valuemax={Math.max(0, count - 1)}
				aria-valuenow={Math.max(0, pointIndex)}
				aria-valuetext={`${dayText(Math.max(0, pointIndex))}: ${format(values[Math.max(0, pointIndex)] ?? 0)}`}
				tabIndex={0}
				onFocus={() => show(current.current >= 0 ? current.current : count - 1)}
				onBlur={hide}
				onKeyDown={onKeyDown}
			>
				<svg
					viewBox={`0 0 ${layout.width} ${layout.height}`}
					width={layout.width}
					height={layout.height}
					// The server draws at a default width, so the box would scale until the real width is
					// measured; a fixed height keeps the plot's height the same on both sides.
					preserveAspectRatio="xMinYMin meet"
					style={{ height: layout.height }}
					aria-hidden="true"
					focusable="false"
					onPointerMove={onPointerMove}
					onPointerLeave={() => {
						if (document.activeElement !== plotRef.current) hide();
					}}
				>
					{weekdays.map((item) => (
						<text
							key={item.row}
							x={0}
							y={layout.top + item.row * layout.step + layout.cell - 1}
						>
							{item.text}
						</text>
					))}
					{months.map((item) => (
						<text
							key={item.column}
							x={layout.labelWidth + item.column * layout.step}
							y={12}
						>
							{item.text}
						</text>
					))}
					{values.map((value, index) => {
						const spot = layout.cellAt(index);
						const shade = level(value);
						return (
							<rect
								key={`${spot.x}-${spot.y}`}
								x={spot.x}
								y={spot.y}
								width={layout.cell}
								height={layout.cell}
								rx={2}
								data-i={index}
								style={
									shade
										? { fill: css, fillOpacity: heatmapOpacity[shade] }
										: { fill: "var(--surface-3)" }
								}
							/>
						);
					})}
					<rect
						x={marker.x - 1}
						y={marker.y - 1}
						width={layout.cell + 2}
						height={layout.cell + 2}
						rx={3}
						fill="none"
						style={{
							stroke: "var(--fg)",
							strokeWidth: 1.5,
							opacity: active >= 0 ? 1 : 0,
						}}
					/>
				</svg>
				<Tip
					tipRef={tipRef}
					on={active >= 0}
					title={active >= 0 ? dayText(active) : ""}
				>
					{active >= 0 ? <TipRow value={format(values[active] ?? 0)} /> : null}
				</Tip>
			</div>
			<div className="heatmap__legend" aria-hidden="true">
				<span>{m.charts_less()}</span>
				{heatmapOpacity.map((opacity, index) => (
					<i
						key={opacity}
						style={{
							background: index ? css : "var(--surface-3)",
							opacity: index ? opacity : 1,
						}}
					/>
				))}
				<span>{m.charts_more()}</span>
			</div>
			<DataTable
				caption={label}
				headers={[m.charts_point(), m.charts_value()]}
				rows={values.map((value, index) => [dayText(index), format(value)])}
			/>
		</figure>
	);
}
