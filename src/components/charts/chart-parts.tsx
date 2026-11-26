import type { CSSProperties, ReactNode, Ref } from "react";
import { m } from "#/i18n/paraglide/messages.js";
import "./chart.css";
import type { Series } from "./chart-series";

/** A colour key: a square, or for a line a short bar that is broken when the series is dashed. */
export function Swatch({
	colour,
	line,
	dash,
}: {
	colour: string;
	line?: boolean;
	dash?: boolean;
}) {
	const style: CSSProperties = {
		background: dash
			? `linear-gradient(90deg, ${colour} 0 36%, transparent 36% 64%, ${colour} 64%)`
			: colour,
	};
	return (
		<span
			className={line ? "chart__swatch chart__swatch--line" : "chart__swatch"}
			style={style}
		/>
	);
}

export function Legend({ series }: { series: readonly Series[] }) {
	return (
		<div className="chart__legend">
			{series.map((item) => (
				<span className="chart__legend-item" key={item.name}>
					<Swatch colour={item.colour} line dash={item.dash} />
					{item.name}
				</span>
			))}
		</div>
	);
}

/**
 * The data of a chart as a table for screen readers. It sits in a block, because a table ignores
 * a 1 px width and the clip must be on a block box.
 */
export function DataTable({
	caption,
	headers,
	rows,
}: {
	caption: string;
	headers: readonly string[];
	rows: readonly (readonly string[])[];
}) {
	return (
		<div className="sr-only">
			<table>
				<caption>{caption}</caption>
				<thead>
					<tr>
						{headers.map((header) => (
							<th scope="col" key={header}>
								{header}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{rows.map((row) => (
						<tr key={row[0]}>
							{row.map((cell, index) =>
								index === 0 ? (
									<th scope="row" key={cell}>
										{cell}
									</th>
								) : (
									<td key={headers[index] ?? cell}>{cell}</td>
								),
							)}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}

/** The hint appended to a chart's label when the keyboard can step through its points. */
export const withKeyboardHint = (title: string) =>
	`${title}. ${m.charts_hint()}`;

/** The positioned tooltip of a chart; the chart moves it with `style.transform`. */
export function Tip({
	tipRef,
	on,
	title,
	children,
}: {
	tipRef: Ref<HTMLDivElement>;
	on: boolean;
	title: string;
	children: ReactNode;
}) {
	return (
		<div
			className={on ? "chart__tip is-on" : "chart__tip"}
			ref={tipRef}
			aria-hidden="true"
		>
			<div className="chart__tip-title">{title}</div>
			{children}
		</div>
	);
}

/** One tooltip line: an optional colour key, a name and a right-aligned value. */
export function TipRow({
	name,
	value,
	colour,
	dash,
}: {
	name?: string;
	value: string;
	colour?: string;
	dash?: boolean;
}) {
	return (
		<div className="chart__tip-row">
			{colour ? <Swatch colour={colour} line={dash} dash={dash} /> : null}
			{name ? <span>{name}</span> : null}
			<span className="t-num">{value}</span>
		</div>
	);
}
