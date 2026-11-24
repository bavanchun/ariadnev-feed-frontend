import { useSortable } from "@dnd-kit/sortable";
import * as m from "motion/react-m";
import type {
	CSSProperties,
	KeyboardEvent,
	PointerEvent,
	ReactNode,
} from "react";
import { cn } from "#/lib/cn";
import { duration, ease } from "#/lib/motion/tokens";
import { MoveGlyph, RemoveGlyph, ResizeGlyph } from "./bento-glyphs";
import type { BentoText } from "./bento-types";

const seconds = (token: keyof typeof duration) => duration[token] / 1000;

type TileProps = {
	id: string;
	name: string;
	w: number;
	h: number;
	/** The width in 12, 8 and 4 columns, for the stylesheet to use until the width is read. */
	spans: number[];
	/** False until the grid has read its width; the stylesheet places the tile until then. */
	measured: boolean;
	single: boolean;
	editing: boolean;
	/** False while the grid must not animate a layout change: the first paint and column changes. */
	animate: boolean;
	resizing: boolean;
	dragging: boolean;
	text: BentoText;
	onRemove: () => void;
	onResizePointerDown: (event: PointerEvent<HTMLButtonElement>) => void;
	onResizeKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
	children: ReactNode;
};

/** One tile of the grid: its body and, in edit mode, the move, resize and remove controls. */
export function BentoTile({
	id,
	name,
	w,
	h,
	spans,
	measured,
	single,
	editing,
	animate,
	resizing,
	dragging,
	text,
	onRemove,
	onResizePointerDown,
	onResizeKeyDown,
	children,
}: TileProps) {
	const { attributes, listeners, setNodeRef, setActivatorNodeRef } =
		useSortable({
			id,
			// A lifted tile stays draggable if edit mode ends under it, so the gesture can finish.
			disabled: !editing && !dragging,
		});
	const label = (kind: string) => `${kind}: ${name}`;
	return (
		<m.section
			ref={setNodeRef}
			layout={animate}
			initial={{ opacity: 0, scale: 0.96 }}
			animate={{ opacity: 1, scale: 1 }}
			exit={{
				opacity: 0,
				scale: 0.96,
				transition: { duration: seconds(2), ease: ease.out },
			}}
			transition={{
				layout: { duration: seconds(3), ease: ease.out },
				default: { duration: seconds(2), ease: ease.out },
			}}
			className={cn(
				"bento-tile",
				dragging && "is-dragging",
				resizing && "is-resizing",
			)}
			data-id={id}
			data-w={w}
			data-h={h}
			aria-label={name}
			style={
				{
					"--span-12": spans[0],
					"--span-8": spans[1],
					"--span-4": spans[2],
					"--rows": h,
					...(measured
						? {
								gridColumn: `span ${w}`,
								gridRow: single ? "auto" : `span ${h}`,
							}
						: {}),
				} as CSSProperties
			}
		>
			<m.div
				layout={animate ? "position" : false}
				className="bento-body"
				inert={editing}
			>
				{children}
			</m.div>
			<button
				{...attributes}
				{...listeners}
				ref={setActivatorNodeRef}
				type="button"
				className="bento-handle"
				data-focus-key={`bento-move:${id}`}
				tabIndex={editing ? 0 : -1}
				aria-label={label(text.move)}
				title={label(text.move)}
			>
				<MoveGlyph />
			</button>
			<button
				type="button"
				className="bento-remove"
				data-focus-key={`bento-remove:${id}`}
				tabIndex={editing ? 0 : -1}
				aria-label={label(text.remove)}
				title={label(text.remove)}
				onClick={onRemove}
			>
				<RemoveGlyph />
			</button>
			<button
				type="button"
				className="bento-resize"
				data-focus-key={`bento-resize:${id}`}
				tabIndex={editing ? 0 : -1}
				aria-label={label(text.resize)}
				title={label(text.resize)}
				onPointerDown={onResizePointerDown}
				onKeyDown={onResizeKeyDown}
			>
				<ResizeGlyph />
			</button>
		</m.section>
	);
}

/** The lifted copy that follows the pointer while a tile is dragged. */
export function BentoTileOverlay({
	w,
	h,
	children,
}: {
	w: number;
	h: number;
	children: ReactNode;
}) {
	return (
		<m.div
			className="bento-tile is-lifted"
			data-w={w}
			data-h={h}
			aria-hidden="true"
			initial={{ scale: 1 }}
			animate={{ scale: 1.02 }}
			transition={{ duration: seconds(1), ease: ease.out }}
		>
			<div className="bento-body">{children}</div>
			<span className="bento-handle">
				<MoveGlyph />
			</span>
		</m.div>
	);
}
