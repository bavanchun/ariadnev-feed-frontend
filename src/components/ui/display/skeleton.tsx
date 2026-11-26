import * as m from "motion/react-m";
import { type ReactNode, useState } from "react";
import { m as messages } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { duration, ease } from "#/lib/motion";
import { useMotionReduced } from "./use-reduced-motion";
import "./display.css";

export type SkeletonPreset =
	| `lines:${number}`
	| "text"
	| "card"
	| `list:${number}`
	| `table:${number}`
	| "chart"
	| "tile"
	| `grid:${number}`;

function Line({ width }: { width: string }) {
	return <div className="skeleton sk-line" style={{ width }} />;
}

function shapes(preset: SkeletonPreset): ReactNode {
	const [kind, count] = preset.split(":");
	const n = Number(count) || 0;
	switch (kind) {
		case "text":
			return <Line width="60%" />;
		case "card":
			return (
				<>
					<div className="skeleton sk-title" />
					<Line width="90%" />
					<Line width="70%" />
					<div className="skeleton sk-block" />
				</>
			);
		case "list":
			return Array.from({ length: n || 4 }, (_, i) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: the rows are identical placeholders.
				<div key={i} className="sk-row">
					<div className="skeleton sk-circle" />
					<div className="sk-stack sk-grow">
						<Line width={`${70 - i * 7}%`} />
						<Line width="38%" />
					</div>
				</div>
			));
		case "table":
			return Array.from({ length: n || 5 }, (_, i) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: the rows are identical placeholders.
				<div key={i} className="sk-row">
					<Line width="6%" />
					<Line width="38%" />
					<Line width="16%" />
					<Line width="12%" />
					<Line width="14%" />
				</div>
			));
		case "chart":
			return (
				<>
					<div className="skeleton sk-title sk-chart-title" />
					<div className="skeleton sk-block sk-chart" />
				</>
			);
		case "tile":
			return (
				<>
					<Line width="40%" />
					<div className="skeleton sk-figure" />
					<Line width="72%" />
				</>
			);
		case "grid":
			return (
				<div className="sk-grid">
					{Array.from({ length: n || 3 }, (_, i) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: the cards are identical placeholders.
						<div key={i} className="card card--pad sk-stack">
							<div className="skeleton sk-title" />
							<Line width="88%" />
							<Line width="64%" />
						</div>
					))}
				</div>
			);
		default:
			return Array.from({ length: n || 3 }, (_, i) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: the lines are identical placeholders.
				<Line key={i} width={i === (n || 3) - 1 ? "55%" : `${92 - i * 6}%`} />
			));
	}
}

/**
 * A waiting placeholder in one of the prototype's presets. The container is `aria-busy` and
 * the shapes are hidden from assistive technology, which hears one "Loading". The shimmer is
 * a 1.4 s loop that stops under reduced motion.
 */
export function Skeleton({
	preset = "lines:3",
	className,
}: {
	preset?: SkeletonPreset;
	className?: string;
}) {
	return (
		<div className={className} aria-busy="true">
			<div className="sk-stack">
				<span className="sr-only">{messages.ui_display_loading()}</span>
				<div className="sk-stack" aria-hidden="true">
					{shapes(preset)}
				</div>
			</div>
		</div>
	);
}

/**
 * A region that goes from waiting to loaded on the client. While `ready` is false the skeleton
 * fills the region, whose size the caller gives with `className`, so nothing moves when the
 * content arrives; the content then fades in over `--dur-2` where the skeleton was. Content
 * that is ready on the first render (it arrived in the server HTML) never fades.
 */
export function SkeletonSwap({
	ready,
	skeleton,
	className,
	children,
}: {
	ready: boolean;
	skeleton: ReactNode;
	className?: string;
	children: ReactNode;
}) {
	const [arrivedReady] = useState(ready);
	const reduced = useMotionReduced();
	const fade = !arrivedReady && !reduced;
	return (
		<div
			className={cn("sk-swap", className)}
			aria-busy={ready ? undefined : true}
		>
			{ready ? (
				<m.div
					initial={fade ? { opacity: 0 } : false}
					animate={{ opacity: 1 }}
					transition={{ duration: duration[2] / 1000, ease: [...ease.out] }}
				>
					{children}
				</m.div>
			) : (
				<div className="sk-swap__skeleton">{skeleton}</div>
			)}
		</div>
	);
}
