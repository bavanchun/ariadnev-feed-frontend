import { type CSSProperties, useId } from "react";
import "./chart.css";
import { type PaletteIndex, paletteColour } from "./chart-series";
import { sparklineLayout } from "./sparkline-layout";

type SparklineProps = {
	values: readonly number[];
	width?: number;
	height?: number;
	/** A palette index; cyan unless told otherwise. */
	colour?: PaletteIndex;
	/** The soft fill under the line. */
	fill?: boolean;
	endDot?: boolean;
	strokeWidth?: number;
	/** Without a label the sparkline is decoration beside a real number and is hidden from readers. */
	label?: string;
};

/** A small trend line on a fixed box. It needs no measuring, so the server draws it as is. */
export function Sparkline({
	values,
	width = 120,
	height = 32,
	colour = 1,
	fill = true,
	endDot = true,
	strokeWidth = 1.5,
	label,
}: SparklineProps) {
	const gradient = useId();
	const css = paletteColour(colour);
	const layout = sparklineLayout(values, width, height);
	const stop = (opacity: number): CSSProperties => ({
		stopColor: css,
		stopOpacity: opacity,
	});
	return (
		<svg
			viewBox={`0 0 ${width} ${height}`}
			width={width}
			height={height}
			className="sparkline"
			role={label ? "img" : undefined}
			aria-label={label}
			aria-hidden={label ? undefined : true}
			focusable="false"
		>
			{fill ? (
				<>
					<defs>
						<linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
							<stop offset="0" style={stop(0.22)} />
							<stop offset="1" style={stop(0)} />
						</linearGradient>
					</defs>
					<path d={layout.fill} fill={`url(#${gradient})`} />
				</>
			) : null}
			<path
				d={layout.line}
				fill="none"
				style={{ stroke: css }}
				strokeWidth={strokeWidth}
				strokeLinejoin="round"
				strokeLinecap="round"
				vectorEffect="non-scaling-stroke"
			/>
			{endDot ? (
				<circle
					cx={layout.end.x}
					cy={layout.end.y}
					r={2}
					style={{ fill: css }}
				/>
			) : null}
		</svg>
	);
}
