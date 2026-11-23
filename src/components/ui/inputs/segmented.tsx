import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import * as m from "motion/react-m";
import { useId, useState } from "react";
import { Icon } from "#/components/icon/icon";
import type { IconName } from "#/components/icon/icon-names";
import { cn } from "#/lib/cn";
import { duration, ease } from "#/lib/motion";
import "./inputs.css";

const arrowKeys = new Set([
	"ArrowLeft",
	"ArrowRight",
	"ArrowUp",
	"ArrowDown",
	"Home",
	"End",
]);

export type SegmentedOption = {
	value: string;
	label?: string;
	icon?: IconName;
	/** Required for an icon-only option. */
	ariaLabel?: string;
	disabled?: boolean;
};

export type SegmentedProps = {
	options: SegmentedOption[];
	value?: string;
	defaultValue?: string;
	onValueChange?: (value: string) => void;
	size?: "sm" | "md";
	/** Names the group for assistive technology. */
	"aria-label": string;
	className?: string;
};

/**
 * One choice out of a few, drawn as a control with a sliding thumb. The thumb is a shared
 * layout element: it moves from the old choice to the new one in `--dur-2`.
 */
export function Segmented({
	options,
	value,
	defaultValue,
	onValueChange,
	size = "md",
	className,
	...props
}: SegmentedProps) {
	const id = useId();
	const [inner, setInner] = useState(defaultValue ?? options[0]?.value);
	const current = value ?? inner;
	const choose = (chosen: string) => {
		setInner(chosen);
		onValueChange?.(chosen);
	};
	return (
		<ToggleGroup
			aria-label={props["aria-label"]}
			value={current ? [current] : []}
			onValueChange={(next) => {
				// A segmented control always has a choice; pressing the chosen one changes nothing.
				const chosen = next[0];
				if (chosen !== undefined) choose(chosen);
			}}
			onKeyDown={(event) => {
				if (!arrowKeys.has(event.key)) return;
				// Base UI's group does not move with the arrows, and a segmented control reads
				// as a radio group: the arrow moves to the next enabled segment and chooses it.
				event.preventDefault();
				const enabled = options.filter((option) => !option.disabled);
				const index = enabled.findIndex((option) => option.value === current);
				const last = enabled.length - 1;
				const target =
					event.key === "Home"
						? 0
						: event.key === "End"
							? last
							: event.key === "ArrowRight" || event.key === "ArrowDown"
								? (index + 1) % enabled.length
								: (index - 1 + enabled.length) % enabled.length;
				const next = enabled[target];
				if (!next) return;
				choose(next.value);
				event.currentTarget
					.querySelector<HTMLElement>(`[data-value="${next.value}"]`)
					?.focus();
			}}
			className={cn(
				"av-segmented",
				size === "sm" && "av-segmented--sm",
				className,
			)}
		>
			{options.map((option) => (
				<Toggle
					key={option.value}
					value={option.value}
					data-value={option.value}
					tabIndex={option.value === current ? 0 : -1}
					disabled={option.disabled}
					aria-label={option.ariaLabel}
					className="av-segmented__item"
				>
					{current === option.value ? (
						<m.span
							layoutId={`${id}-thumb`}
							className="av-segmented__thumb"
							aria-hidden="true"
							transition={{ duration: duration[2] / 1000, ease: ease.out }}
						/>
					) : null}
					{option.icon ? <Icon name={option.icon} size={14} /> : null}
					{option.label !== undefined ? <span>{option.label}</span> : null}
				</Toggle>
			))}
		</ToggleGroup>
	);
}
