import { m } from "#/i18n/paraglide/messages.js";
import { cliffBox, cliffEdges, cliffLayout } from "./cliff-layout";

const layout = cliffLayout();

/** The 404's figure: the star line of the missing page climbs, then falls off the chart. */
export function CliffFigure({ route }: { route: string }) {
	return (
		<figure
			className="sx-figure"
			role="img"
			aria-label={m.common_sx_nf_chart({ route })}
		>
			<figcaption className="sx-figure__head" aria-hidden="true">
				<span className="t-repo">{route}</span>
				<span className="sx-figure__zero">{m.common_sx_nf_zero()}</span>
			</figcaption>
			<div className="sx-figure__plot">
				<svg
					className="sx-cliff"
					viewBox={`0 0 ${cliffBox.width} ${cliffBox.height}`}
					aria-hidden="true"
					focusable="false"
				>
					{layout.gridY.map((y) => (
						<line
							key={y}
							className="sx-cliff__grid"
							x1={cliffEdges.left}
							x2={cliffEdges.right}
							y1={y}
							y2={y}
						/>
					))}
					<line
						className="sx-cliff__axis"
						x1={cliffEdges.left}
						x2={cliffEdges.right}
						y1={layout.axisY}
						y2={layout.axisY}
					/>
					<path className="sx-cliff__line" d={layout.line} />
					<g className="sx-cliff__dots">
						{layout.dots.map((dot) => (
							<circle key={dot.x} cx={dot.x} cy={dot.y} r={2.6} />
						))}
					</g>
					<path className="sx-cliff__fall" d={layout.fall} />
					<g className="sx-cliff__mark">
						<line
							x1={layout.today.x}
							x2={layout.today.x}
							y1={layout.today.top}
							y2={layout.today.bottom}
							className="sx-cliff__today"
						/>
						<circle
							cx={layout.today.x}
							cy={layout.today.bottom}
							r={4.5}
							className="sx-cliff__zero"
						/>
					</g>
				</svg>
			</div>
			<div className="sx-figure__axis" aria-hidden="true">
				<span>{m.common_sx_nf_ago()}</span>
				<span>{m.common_sx_nf_today()}</span>
			</div>
		</figure>
	);
}
