import { Popover as BasePopover } from "@base-ui/react/popover";
import type { ReactElement, ReactNode } from "react";
import { useFocusReturn } from "./focus-return";
import { layerCollision } from "./layer-collision";
import { useLayerContainer } from "./layer-host";
import "./layers.css";

export type PopoverProps = {
	/** The element that opens the popover; Base UI renders it as the trigger. */
	trigger: ReactElement;
	/** The popover's accessible name. */
	label: string;
	children: ReactNode;
	side?: "top" | "bottom" | "left" | "right";
	align?: "start" | "center" | "end";
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
};

/**
 * A small panel of content or settings anchored to its trigger, on glass. Focus moves to its
 * first control; Escape and a click outside close it and focus returns to the trigger, or to
 * the screen heading when the trigger is gone.
 */
export function Popover({
	trigger,
	label,
	children,
	side = "bottom",
	align = "start",
	open,
	defaultOpen,
	onOpenChange,
}: PopoverProps) {
	const container = useLayerContainer();
	const { capture, finalFocus } = useFocusReturn();
	return (
		<BasePopover.Root
			open={open}
			defaultOpen={defaultOpen}
			onOpenChange={(next, details) => {
				if (next) capture(details.trigger);
				onOpenChange?.(next);
			}}
		>
			<BasePopover.Trigger render={trigger} />
			<BasePopover.Portal container={container}>
				<BasePopover.Positioner
					className="layer-positioner"
					side={side}
					align={align}
					sideOffset={6}
					collisionPadding={8}
					collisionAvoidance={layerCollision}
				>
					<BasePopover.Popup
						className="popover layer-glass layer-pop"
						aria-label={label}
						finalFocus={finalFocus}
					>
						{children}
					</BasePopover.Popup>
				</BasePopover.Positioner>
			</BasePopover.Portal>
		</BasePopover.Root>
	);
}
