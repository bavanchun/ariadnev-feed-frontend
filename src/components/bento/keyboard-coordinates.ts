import type { KeyboardCoordinateGetter } from "@dnd-kit/core";
import { type Direction, neighbourTowards, type Placement } from "./model";

const directions: Record<string, Direction> = {
	ArrowLeft: "left",
	ArrowRight: "right",
	ArrowUp: "up",
	ArrowDown: "down",
};

/**
 * Where a keyboard move goes: an arrow key moves the lifted tile onto the tile that lies in
 * that direction on the grid, so Up and Down change rows and Left and Right change columns,
 * whatever the tiles' spans. The coordinates put the lifted tile's centre on that tile's centre.
 */
export function gridKeyboardCoordinates(
	placements: () => readonly Placement[],
): KeyboardCoordinateGetter {
	return (
		event,
		{ context: { active, droppableRects }, currentCoordinates },
	) => {
		const direction = directions[event.code];
		if (!direction || !active) return undefined;
		event.preventDefault();
		const target = neighbourTowards(placements(), String(active.id), direction);
		const targetRect = target ? droppableRects.get(target) : undefined;
		const ownRect = droppableRects.get(active.id);
		if (!targetRect || !ownRect) return currentCoordinates;
		return {
			x: targetRect.left + targetRect.width / 2 - ownRect.width / 2,
			y: targetRect.top + targetRect.height / 2 - ownRect.height / 2,
		};
	};
}
