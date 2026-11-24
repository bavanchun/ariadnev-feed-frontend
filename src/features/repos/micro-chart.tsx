import {
	type KeyboardEvent,
	type PointerEvent,
	type ReactNode,
	useRef,
	useState,
} from "react";
import { DataTable } from "#/components/charts/chart-parts";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import "../core-screens/core.css";
import "./repo.css";

/** Ten units of the drawing's width belong to each day, so a bar or a step is whole units wide. */
export const microDay = 10;
/** The drawing is a hundred units tall; its labels are placed as a share of that. */
export const microHeight = 100;

/**
 * A small SVG chart for one repository's page: a drawing on a fixed grid stretched to its card
 * (strokes stay crisp with `non-scaling-stroke`), axis labels in HTML, a readout of the day under
 * the pointer or the keyboard's cursor, and a table for screen readers. Left and right arrows,
 * Home and End step through the days; the pointer and touch pick the day under them.
 */
export function MicroChart({
	title,
	days,
	yLabels,
	xLabels,
	legend,
	className,
	readout,
	table,
	children,
}: {
	title: string;
	/** How many days the drawing holds. */
	days: number;
	/** Each label sits at `at` percent of the height. */
	yLabels: { at: number; text: string }[];
	/** The first and the last day. */
	xLabels: [first: string, last: string];
	legend: ReactNode;
	className?: string;
	/** What the readout says about one day. */
	readout: (index: number) => ReactNode;
	/** One row per day; the first cell names the day. */
	table: { caption: string; headers: string[]; rows: string[][] };
	/** The shapes, in units of `microDay` wide and `microHeight` tall. */
	children: ReactNode;
}) {
	const [active, setActive] = useState(days - 1);
	const [spoken, setSpoken] = useState(false);
	const svg = useRef<SVGSVGElement>(null);

	const pick = (index: number, speak: boolean) => {
		setActive(Math.max(0, Math.min(days - 1, index)));
		setSpoken(speak);
	};
	const fromPointer = (event: PointerEvent) => {
		const box = svg.current?.getBoundingClientRect();
		if (!box) return active;
		return Math.floor(
			((event.clientX - box.left) / Math.max(1, box.width)) * days,
		);
	};
	const onKeyDown = (event: KeyboardEvent) => {
		const next =
			event.key === "ArrowRight"
				? active + 1
				: event.key === "ArrowLeft"
					? active - 1
					: event.key === "Home"
						? 0
						: event.key === "End"
							? days - 1
							: null;
		if (next === null) return;
		event.preventDefault();
		pick(next, true);
	};
	const row = table.rows[active] ?? [];
	const valueText = row
		.map((cell, index) =>
			index === 0 ? cell : `${table.headers[index] ?? ""} ${cell}`.trim(),
		)
		.join(", ");

	return (
		<figure className={cn("core-micro", className)}>
			{legend}
			<div
				className="core-micro__plot"
				role="slider"
				aria-label={`${title}. ${m.core_micro_hint()}`}
				aria-orientation="horizontal"
				aria-valuemin={0}
				aria-valuemax={days - 1}
				aria-valuenow={active}
				aria-valuetext={valueText}
				tabIndex={0}
				onPointerMove={(event) => pick(fromPointer(event), false)}
				onPointerDown={(event) => pick(fromPointer(event), false)}
				onKeyDown={onKeyDown}
			>
				<div className="core-micro__y" aria-hidden="true">
					{yLabels.map((label) => (
						<span key={label.text} style={{ top: `${label.at.toFixed(2)}%` }}>
							{label.text}
						</span>
					))}
				</div>
				<svg
					ref={svg}
					className="core-micro__svg"
					viewBox={`0 0 ${days * microDay} ${microHeight}`}
					preserveAspectRatio="none"
					aria-hidden="true"
					focusable="false"
				>
					<rect
						className="core-micro__band"
						x={active * microDay}
						y={0}
						width={microDay}
						height={microHeight}
					/>
					{children}
				</svg>
			</div>
			<div className="core-micro__x" aria-hidden="true">
				<span>{xLabels[0]}</span>
				<span>{xLabels[1]}</span>
			</div>
			<p
				className="core-micro__readout t-sm"
				aria-live={spoken ? "polite" : "off"}
			>
				{readout(active)}
			</p>
			<DataTable
				caption={table.caption}
				headers={table.headers}
				rows={table.rows}
			/>
		</figure>
	);
}
