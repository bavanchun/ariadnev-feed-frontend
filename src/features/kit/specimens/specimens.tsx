// Small static specimens the foundation sections show next to the tokens. They are
// documentation, drawn with the prototype's rules in ../kit.css; the product components that
// replace them (badges, chips, stats, charts) are built with their own recipes later.
import { type CSSProperties, type ReactNode, useId } from "react";
import { Icon } from "#/components/icon/icon";
import type { IconName } from "#/components/icon/icon-names";
import { cn } from "#/lib/cn";
import { number, percent, signed } from "#/lib/format";

/** A data hue 0 to 5, or a semantic tone, as the prototype names them. */
export type BadgeTone =
	| "brand"
	| "pos"
	| "neg"
	| "warn"
	| "info"
	| 0
	| 1
	| 2
	| 3
	| 4
	| 5;

export function Badge({
	children,
	tone,
	dot,
	icon,
}: {
	children: ReactNode;
	tone?: BadgeTone;
	dot?: boolean;
	icon?: IconName;
}) {
	const toneClass =
		tone === undefined
			? ""
			: typeof tone === "number"
				? `ks-c-${tone}`
				: `ks-badge--${tone}`;
	return (
		<span className={cn("ks-badge", toneClass, dot && "ks-badge--dot")}>
			{icon ? <Icon name={icon} size={12} /> : null}
			{children}
		</span>
	);
}

export function Chip({
	label,
	hue,
	pressed,
	size,
	lang,
}: {
	label: string;
	hue?: 0 | 1 | 2 | 3 | 4 | 5;
	/** Present only on a chip that toggles. */
	pressed?: boolean;
	size?: "sm";
	lang?: string;
}) {
	const selectable = pressed !== undefined;
	const className = cn(
		"ks-chip",
		hue !== undefined && `ks-c-${hue}`,
		size === "sm" && "ks-chip--sm",
	);
	const content = (
		<>
			{selectable ? (
				<span className="ks-chip__check" aria-hidden="true">
					<Icon name="check" size={12} />
				</span>
			) : null}
			{hue !== undefined ? (
				<span className="ks-chip__dot" aria-hidden="true" />
			) : null}
			<span>{label}</span>
		</>
	);
	return selectable ? (
		<button
			type="button"
			className={className}
			aria-pressed={pressed}
			lang={lang}
		>
			{content}
		</button>
	) : (
		<span className={className} lang={lang}>
			{content}
		</span>
	);
}

/** A change in a figure: lime up, rose down, neutral flat, always with an arrow or a dash. */
export function Delta({
	value,
	asPercent,
}: {
	value: number;
	asPercent?: boolean;
}) {
	const direction = value > 0 ? "pos" : value < 0 ? "neg" : "flat";
	const text = asPercent ? percent(value, { signed: true }) : signed(value);
	return (
		<span className={cn("ks-delta", `ks-delta--${direction}`)}>
			<Icon
				name={
					direction === "flat"
						? "minus"
						: direction === "pos"
							? "arrow-up"
							: "arrow-down"
				}
				size={14}
			/>
			<span>{text}</span>
		</span>
	);
}

export function Avatar({
	name,
	initials,
	size,
}: {
	name: string;
	initials: string;
	size?: "sm";
}) {
	return (
		<span
			className={cn("ks-avatar ks-c-0", size === "sm" && "ks-avatar--sm")}
			role="img"
			aria-label={name}
		>
			{initials}
		</span>
	);
}

export function Stat({
	label,
	value,
	delta,
	deltaAsPercent,
}: {
	label: string;
	value: number;
	delta: number;
	deltaAsPercent?: boolean;
}) {
	return (
		<div className="ks-stat">
			<span className="ks-stat__label">{label}</span>
			<div className="ks-stat__row">
				<span className="ks-stat__value">{number(value)}</span>
				<Delta value={delta} asPercent={deltaAsPercent} />
			</div>
		</div>
	);
}

export function Banner({
	tone,
	icon,
	title,
	text,
}: {
	tone: "info" | "pos" | "warn" | "neg";
	icon: IconName;
	title: string;
	text: string;
}) {
	return (
		<div
			className={cn("ks-banner", `ks-banner--${tone}`)}
			role={tone === "neg" ? "alert" : "status"}
		>
			<span className="ks-banner__icon">
				<Icon name={icon} size={18} />
			</span>
			<div className="ks-banner__body">
				<div className="ks-banner__title">{title}</div>
				<div className="ks-banner__text">{text}</div>
			</div>
		</div>
	);
}

/** A labelled search field with the leading icon, as the kit's form specimens draw it. */
export function SearchField({
	label,
	placeholder,
}: {
	label: string;
	placeholder: string;
}) {
	const id = useId();
	return (
		<div className="ks-field">
			<label className="ks-field__label" htmlFor={id}>
				{label}
			</label>
			<span className="ks-input-wrap">
				<Icon name="search" size={16} />
				<input
					id={id}
					className="ks-input"
					type="search"
					placeholder={placeholder}
				/>
			</span>
		</div>
	);
}

/** A trend line with a soft fill and an end dot, drawn on a fixed viewBox. */
export function Sparkline({
	values,
	label,
	width = 120,
	height = 32,
}: {
	values: readonly number[];
	label: string;
	width?: number;
	height?: number;
}) {
	const gradientId = useId();
	const pad = 2;
	const min = Math.min(...values);
	const max = Math.max(...values);
	const span = max - min || 1;
	const points = values.map((value, index) => [
		pad + (index / Math.max(1, values.length - 1)) * (width - pad * 2),
		height - pad - ((value - min) / span) * (height - pad * 2),
	]);
	const line = points
		.map(
			([x, y], index) =>
				`${index ? "L" : "M"}${(x ?? 0).toFixed(1)} ${(y ?? 0).toFixed(1)}`,
		)
		.join(" ");
	const first = points[0] ?? [0, 0];
	const last = points[points.length - 1] ?? [0, 0];
	const colour = "var(--data-1)";
	const stop = (opacity: number): CSSProperties => ({
		stopColor: colour,
		stopOpacity: opacity,
	});
	return (
		<svg
			viewBox={`0 0 ${width} ${height}`}
			width={width}
			height={height}
			className="ks-sparkline"
			role="img"
			aria-label={label}
			focusable="false"
		>
			<defs>
				<linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" style={stop(0.22)} />
					<stop offset="1" style={stop(0)} />
				</linearGradient>
			</defs>
			<path
				d={`${line} L${(last[0] ?? 0).toFixed(1)} ${height} L${(first[0] ?? 0).toFixed(1)} ${height} Z`}
				fill={`url(#${gradientId})`}
			/>
			<path
				d={line}
				fill="none"
				style={{ stroke: colour }}
				strokeWidth={1.5}
				strokeLinejoin="round"
				strokeLinecap="round"
				vectorEffect="non-scaling-stroke"
			/>
			<circle cx={last[0]} cy={last[1]} r={2} style={{ fill: colour }} />
		</svg>
	);
}
