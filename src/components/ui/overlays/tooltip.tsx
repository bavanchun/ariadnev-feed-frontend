import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import type { ReactElement, ReactNode } from "react";
import { layerCollision } from "./layer-collision";
import { useLayerContainer } from "./layer-host";
import "./layers.css";

/** One shared delay for every tooltip below it: after the first shows, the next opens at once. */
export function TooltipProvider({ children }: { children: ReactNode }) {
	return (
		<BaseTooltip.Provider delay={380} closeDelay={0}>
			{children}
		</BaseTooltip.Provider>
	);
}

export type TooltipProps = {
	/** The hint; it repeats or adds to what the element already says and is never the only way to reach it. */
	text: string;
	/** The element the hint belongs to, such as an icon button. */
	children: ReactElement;
	side?: "top" | "bottom" | "left" | "right";
	defaultOpen?: boolean;
};

/**
 * A short hint on hover or keyboard focus. It fades in over the shortest duration, sits eight
 * pixels from its anchor, and never takes pointer events itself. Icon-only buttons wrap
 * themselves with it through their `tooltip` prop.
 */
export function Tooltip({
	text,
	children,
	side = "top",
	defaultOpen,
}: TooltipProps) {
	const container = useLayerContainer();
	return (
		<BaseTooltip.Root defaultOpen={defaultOpen}>
			<BaseTooltip.Trigger render={children} />
			<BaseTooltip.Portal container={container}>
				<BaseTooltip.Positioner
					className="layer-positioner layer-positioner--tooltip"
					side={side}
					sideOffset={8}
					collisionPadding={8}
					collisionAvoidance={layerCollision}
				>
					<BaseTooltip.Popup className="tooltip layer-pop" role="tooltip">
						{text}
					</BaseTooltip.Popup>
				</BaseTooltip.Positioner>
			</BaseTooltip.Portal>
		</BaseTooltip.Root>
	);
}
