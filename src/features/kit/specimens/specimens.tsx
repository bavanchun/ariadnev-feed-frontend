// Small static specimens the foundation sections show next to the tokens. They are
// documentation, drawn with the prototype's rules in ../kit.css; the product components that
// replace them (badges, chips, stats, charts) are built with their own recipes later.
import { useId } from "react";
import { Icon } from "#/components/icon/icon";
import type { IconName } from "#/components/icon/icon-names";
import { cn } from "#/lib/cn";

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
