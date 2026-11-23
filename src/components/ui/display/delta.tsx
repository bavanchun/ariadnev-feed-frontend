import { Icon } from "#/components/icon/icon";
import { m } from "#/i18n/paraglide/messages.js";
import { percent, signed } from "#/lib/format";
import { changeColour } from "./colour-policy";
import "./display.css";

type DeltaProps = {
	value: number;
	/** Formats the signed figure that is drawn; the default is a signed plain number. */
	format?: (value: number) => string;
	/** Draw the value as a percentage. */
	asPercent?: boolean;
};

const arrows = { up: "arrow-up", down: "arrow-down", flat: "minus" } as const;

/**
 * A change: lime and an up arrow for an increase, rose and a down arrow for a decrease,
 * neutral and a dash when nothing moved. The figure carries the sign (a true minus, from
 * `src/lib/format`) and the screen reader hears the direction in words.
 */
export function Delta({ value, format, asPercent }: DeltaProps) {
	const change = changeColour(value);
	const draw =
		format ??
		(asPercent
			? (n: number) => percent(n, { signed: true })
			: (n: number) => signed(n));
	const magnitude = draw(Math.abs(value)).replace(/^[+−-]/, "");
	const spoken =
		change === "up"
			? m.ui_display_delta_up({ value: magnitude })
			: change === "down"
				? m.ui_display_delta_down({ value: magnitude })
				: m.ui_display_delta_flat();
	return (
		<span className={`delta is-${change}`}>
			<Icon name={arrows[change]} size={14} />
			<span aria-hidden="true">{draw(value)}</span>
			<span className="sr-only">{spoken}</span>
		</span>
	);
}
