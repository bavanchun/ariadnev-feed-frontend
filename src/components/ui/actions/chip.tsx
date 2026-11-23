import { Toggle } from "@base-ui/react/toggle";
import { Icon } from "#/components/icon/icon";
import type { IconName } from "#/components/icon/icon-names";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import "./actions.css";

type Hue = 0 | 1 | 2 | 3 | 4 | 5;

type ChipBase = {
	label: string;
	/** Paints only the small dot; selection never takes this colour. */
	color?: Hue;
	icon?: IconName;
	size?: "sm";
	/** Language of the label when it differs from the page. */
	lang?: string;
	className?: string;
};

export type ChipProps = ChipBase &
	(
		| {
				/** A chip that toggles: `aria-pressed`, wash, hairline and a check when on. */
				pressed?: boolean;
				defaultPressed?: boolean;
				onPressedChange?: (pressed: boolean) => void;
				onRemove?: never;
		  }
		| {
				/** A removable chip: a label and a remove button. */
				onRemove: () => void;
				pressed?: never;
				defaultPressed?: never;
				onPressedChange?: never;
		  }
		| {
				pressed?: never;
				defaultPressed?: never;
				onPressedChange?: never;
				onRemove?: never;
				/** A plain, static chip has neither. */
				toggle?: false;
		  }
	);

export function Chip(props: ChipProps) {
	const { label, color, icon, size, lang, className } = props;
	const classes = cn("av-chip", size === "sm" && "av-chip--sm", className);
	const dot =
		color !== undefined ? (
			<span className="av-chip__dot" aria-hidden="true" />
		) : null;
	const body = (
		<>
			{dot}
			{icon ? <Icon name={icon} size={14} /> : null}
			<span>{label}</span>
		</>
	);
	const hue = color;

	if ("onRemove" in props && props.onRemove) {
		return (
			<span className={classes} data-hue={hue} lang={lang}>
				{body}
				<button
					type="button"
					className="av-chip__remove"
					aria-label={m.ui_inputs_chip_remove({ label })}
					onClick={props.onRemove}
				>
					<Icon name="x" size={12} />
				</button>
			</span>
		);
	}
	if (
		props.pressed !== undefined ||
		props.defaultPressed !== undefined ||
		props.onPressedChange
	) {
		return (
			<Toggle
				className={classes}
				data-hue={hue}
				lang={lang}
				pressed={props.pressed}
				defaultPressed={props.defaultPressed}
				onPressedChange={props.onPressedChange}
			>
				<span className="av-chip__check" aria-hidden="true">
					<Icon name="check" size={12} />
				</span>
				{body}
			</Toggle>
		);
	}
	return (
		<span className={classes} data-hue={hue} lang={lang}>
			{body}
		</span>
	);
}
