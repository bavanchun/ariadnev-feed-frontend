import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import type { ReactElement } from "react";
import { layerCollision } from "#/components/ui/overlays/layer-collision";
import { useLayerContainer } from "#/components/ui/overlays/layer-host";
import "#/components/ui/overlays/layers.css";

/**
 * A tooltip that can be switched off without changing the element tree: the sidebar's labels are
 * visible when it is open, so its items need a hint only while it is a rail. The trigger stays
 * mounted either way, so focus never drops when the rail opens or closes.
 */
export function NavTooltip({
	text,
	children,
	side = "right",
	active = true,
	always = false,
}: {
	text: string;
	children: ReactElement;
	side?: "top" | "bottom" | "left" | "right";
	/** False when the element already shows the text. */
	active?: boolean;
	/** Shorthand for an icon-only control, which always needs the hint. */
	always?: boolean;
}) {
	const container = useLayerContainer();
	return (
		<BaseTooltip.Root disabled={!(always || active)}>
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
