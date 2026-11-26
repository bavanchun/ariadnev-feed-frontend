import {
	type Announcements,
	closestCenter,
	DndContext,
	type DragEndEvent,
	type DragOverEvent,
	DragOverlay,
	type DragStartEvent,
	KeyboardSensor,
	MouseSensor,
	TouchSensor,
	useSensor,
	useSensors,
} from "@dnd-kit/core";
import { SortableContext } from "@dnd-kit/sortable";
import { AnimatePresence } from "motion/react";
import {
	type KeyboardEvent,
	type PointerEvent,
	useCallback,
	useEffect,
	useId,
	useMemo,
	useRef,
	useState,
} from "react";
import { cn } from "#/lib/cn";
import { duration, ease } from "#/lib/motion/tokens";
import { BentoTile, BentoTileOverlay } from "./bento-tile";
import type { BentoChange, BentoText, TileRenderer } from "./bento-types";
import "./bento.css";
import { gridKeyboardCoordinates } from "./keyboard-coordinates";
import {
	type Catalogue,
	isSingleColumn,
	type Layout,
	type LayoutTile,
	moveTile,
	placeTiles,
	type ResizeKey,
	removeTile,
	resizeTile,
	type Span,
	snapResize,
	stepSpan,
	toColumns,
} from "./model";
import { measureGrid, useGridColumns } from "./use-grid-columns";

type BentoGridProps = {
	catalogue: Catalogue;
	layout: Layout;
	editing: boolean;
	text: BentoText;
	tileName: (id: string) => string;
	renderTile: TileRenderer;
	/** Called after every edit with the new layout and what changed. */
	onChange: (layout: LayoutTile[], change: BentoChange) => void;
	/** Called when a tile is removed, so the owner can offer Undo. */
	onRemove: (id: string, layout: LayoutTile[], previous: Layout) => void;
	/** Sentences for a screen reader that are not part of a drag. */
	announce: (message: string) => void;
	/** Where focus goes when a removal leaves no tile at that position. */
	focusFallback?: () => void;
	/** On a one-column grid tiles take their content's height instead of their rows. */
	fitSingleColumn?: boolean;
	className?: string;
};

const columnCounts = [12, 8, 4] as const;

const resizeKeys = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]);

/**
 * The bento grid: tiles in a CSS grid with 12, 8 or 4 columns, edited by pointer, touch and
 * keyboard. The layout is controlled; during a drag the grid keeps a draft order of its own
 * and hands the owner one change when the tile is dropped.
 */
export function BentoGrid({
	catalogue,
	layout,
	editing,
	text,
	tileName,
	renderTile,
	onChange,
	onRemove,
	announce,
	focusFallback,
	fitSingleColumn = false,
	className,
}: BentoGridProps) {
	const gridRef = useRef<HTMLDivElement>(null);
	const [columns, measured] = useGridColumns(gridRef);
	const dndId = useId();

	const [draft, setDraft] = useState<LayoutTile[] | null>(null);
	const draftRef = useRef<LayoutTile[] | null>(null);
	const startRef = useRef<Layout>(layout);
	const [activeId, setActiveId] = useState<string | null>(null);
	const [preview, setPreview] = useState<{ id: string; span: Span } | null>(
		null,
	);
	const gesture = useRef(false);

	const shown = draft ?? layout;
	const tiles = useMemo(() => {
		const placed = toColumns(shown, catalogue, columns);
		return preview
			? placed.map((tile) =>
					tile.id === preview.id ? { ...tile, ...preview.span } : tile,
				)
			: placed;
	}, [shown, catalogue, columns, preview]);
	const single = fitSingleColumn && isSingleColumn(shown, catalogue, columns);
	// What the stylesheet needs to lay the board out at the width it is drawn at, before the
	// width has been read: every tile's width in each column count, and whether the phone grid
	// fits its content.
	const spans = useMemo(
		() =>
			columnCounts.map((count) =>
				toColumns(shown, catalogue, count).map((tile) => tile.w),
			),
		[shown, catalogue],
	);
	const singleOnPhone = fitSingleColumn && isSingleColumn(shown, catalogue, 4);

	// Layout animation runs for edits only: not for the first paint, a column change, an
	// edit-mode switch, or the live preview of a pointer resize.
	const [ready, setReady] = useState(false);
	useEffect(() => {
		const frame = requestAnimationFrame(() => setReady(true));
		return () => cancelAnimationFrame(frame);
	}, []);
	const settled = useRef({ columns, editing });
	const steady =
		settled.current.columns === columns && settled.current.editing === editing;
	useEffect(() => {
		settled.current = { columns, editing };
	});
	const animate = ready && steady && !preview;

	const placements = useRef(placeTiles(tiles, columns));
	placements.current = placeTiles(tiles, columns);

	const sensors = useSensors(
		useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
		useSensor(TouchSensor, { activationConstraint: { distance: 4 } }),
		useSensor(KeyboardSensor, {
			coordinateGetter: gridKeyboardCoordinates(() => placements.current),
		}),
	);

	const position = (list: Layout, id: string) =>
		list.findIndex((tile) => tile.id === id) + 1;
	const announcements: Announcements = {
		onDragStart: ({ active }) => {
			const id = String(active.id);
			return text.pickedUp(
				tileName(id),
				position(draftRef.current ?? layout, id),
				layout.length,
			);
		},
		onDragOver: ({ active, over }) => {
			if (!over) return undefined;
			const id = String(active.id);
			return text.movedTo(
				tileName(id),
				position(draftRef.current ?? layout, id),
				layout.length,
			);
		},
		onDragEnd: ({ active }) => {
			const id = String(active.id);
			return text.dropped(
				tileName(id),
				position(draftRef.current ?? layout, id),
				layout.length,
			);
		},
		onDragCancel: ({ active }) => {
			const id = String(active.id);
			return text.cancelled(tileName(id), position(startRef.current, id));
		},
	};

	function handleDragStart({ active }: DragStartEvent) {
		gesture.current = true;
		startRef.current = layout;
		draftRef.current = [...layout];
		setDraft(draftRef.current);
		setActiveId(String(active.id));
	}
	function handleDragOver({ active, over }: DragOverEvent) {
		const current = draftRef.current;
		if (!over || !current || active.id === over.id) return;
		const to = current.findIndex((tile) => tile.id === over.id);
		const next = moveTile(current, String(active.id), to);
		draftRef.current = next;
		setDraft(next);
	}
	function finishDrag(commit: boolean, id: string) {
		const final = draftRef.current;
		const previous = startRef.current;
		draftRef.current = null;
		gesture.current = false;
		setActiveId(null);
		setDraft(null);
		if (commit && final?.some((tile, i) => tile.id !== previous[i]?.id)) {
			onChange(final, { reason: "move", id, previous });
		}
	}
	function handleDragEnd({ active }: DragEndEvent) {
		finishDrag(true, String(active.id));
	}

	// Pointer resize: the corner follows the pointer in whole columns and rows, and the tile
	// changes size live; the change is handed over when the pointer is released.
	function startResize(id: string, event: PointerEvent<HTMLButtonElement>) {
		const grid = gridRef.current;
		const tile = tiles.find((t) => t.id === id);
		const entry = catalogue.find((e) => e.id === id);
		if (
			!editing ||
			event.button > 0 ||
			gesture.current ||
			!grid ||
			!tile ||
			!entry
		)
			return;
		event.preventDefault();
		gesture.current = true;
		const metrics = measureGrid(grid, columns);
		const start: Span = { w: tile.w, h: tile.h };
		const { pointerId, clientX: startX, clientY: startY } = event;
		const previous = layout;
		let last = start;
		try {
			event.currentTarget.setPointerCapture(pointerId);
		} catch {
			// The pointer is gone already.
		}
		const onMove = (move: globalThis.PointerEvent) => {
			if (move.pointerId !== pointerId) return;
			last = snapResize(
				start,
				{
					columns: Math.round(
						(move.clientX - startX) / (metrics.column + metrics.gap),
					),
					rows: Math.round(
						(move.clientY - startY) / (metrics.row + metrics.gap),
					),
				},
				entry,
				columns,
			);
			setPreview((current) =>
				current && current.span.w === last.w && current.span.h === last.h
					? current
					: { id, span: last },
			);
		};
		const end = (commit: boolean) => {
			window.removeEventListener("pointermove", onMove);
			window.removeEventListener("pointerup", onUp);
			window.removeEventListener("pointercancel", onCancel);
			window.removeEventListener("blur", onCancel);
			gesture.current = false;
			setPreview(null);
			if (commit && (last.w !== start.w || last.h !== start.h)) {
				commitResize(id, last, previous);
			}
		};
		const onUp = (up: globalThis.PointerEvent) => {
			if (up.pointerId === pointerId) end(true);
		};
		const onCancel = () => end(false);
		window.addEventListener("pointermove", onMove);
		window.addEventListener("pointerup", onUp);
		window.addEventListener("pointercancel", onCancel);
		window.addEventListener("blur", onCancel);
	}

	function commitResize(id: string, span: Span, previous: Layout) {
		const next = resizeTile(layout, catalogue, id, span, columns);
		onChange(next, { reason: "resize", id, previous });
		const tile = next.find((t) => t.id === id);
		if (tile) announce(text.resized(tileName(id), tile.w, tile.h));
	}

	function keyResize(id: string, event: KeyboardEvent<HTMLButtonElement>) {
		if (!resizeKeys.has(event.key)) return;
		const tile = tiles.find((t) => t.id === id);
		const entry = catalogue.find((e) => e.id === id);
		if (!tile || !entry) return;
		event.preventDefault();
		const span = stepSpan(
			{ w: tile.w, h: tile.h },
			event.key as ResizeKey,
			event.shiftKey,
			entry,
			columns,
		);
		if (span.w === tile.w && span.h === tile.h) return;
		commitResize(id, span, layout);
	}

	// After a removal focus moves to the remove button of the tile now at the same position,
	// or to the owner's fallback when none is left there.
	const focusIndex = useRef<number | null>(null);
	const removeAt = useCallback(
		(id: string) => {
			const index = layout.findIndex((tile) => tile.id === id);
			const active = document.activeElement;
			const owns = gridRef.current
				?.querySelector(`[data-id="${id}"]`)
				?.contains(active);
			focusIndex.current = owns || active === document.body ? index : null;
			onRemove(id, removeTile(layout, id), layout);
		},
		[layout, onRemove],
	);
	useEffect(() => {
		const index = focusIndex.current;
		if (index === null) return;
		focusIndex.current = null;
		const next = layout[index];
		const control = next
			? gridRef.current?.querySelector<HTMLElement>(
					`[data-focus-key="bento-remove:${next.id}"]`,
				)
			: null;
		if (editing && control) control.focus({ preventScroll: true });
		else focusFallback?.();
	}, [layout, editing, focusFallback]);

	// Escape cancels a drag through dnd-kit; a pointer gesture ends when edit mode does.
	useEffect(() => {
		if (!editing) {
			setPreview(null);
			gesture.current = false;
		}
	}, [editing]);

	const activeTile = tiles.find((tile) => tile.id === activeId);

	return (
		<DndContext
			id={dndId}
			sensors={sensors}
			collisionDetection={closestCenter}
			accessibility={{
				announcements,
				screenReaderInstructions: { draggable: text.instructions },
			}}
			onDragStart={handleDragStart}
			onDragOver={handleDragOver}
			onDragEnd={handleDragEnd}
			onDragCancel={({ active }) => finishDrag(false, String(active.id))}
		>
			<SortableContext
				items={tiles.map((tile) => tile.id)}
				strategy={() => null}
			>
				<div className="bento-frame">
					<section
						ref={gridRef}
						aria-label={text.board}
						className={cn(
							"bento",
							editing && "is-editing",
							single && "is-single",
							singleOnPhone && "is-single-phone",
							className,
						)}
						style={
							measured
								? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }
								: undefined
						}
					>
						<AnimatePresence initial={false}>
							{tiles.map((tile, index) => (
								<BentoTile
									key={tile.id}
									id={tile.id}
									name={tileName(tile.id)}
									w={tile.w}
									h={tile.h}
									spans={spans.map((list) => list[index] ?? tile.w)}
									measured={measured}
									single={single}
									editing={editing}
									animate={animate}
									resizing={preview?.id === tile.id}
									dragging={activeId === tile.id}
									text={text}
									onRemove={() => removeAt(tile.id)}
									onResizePointerDown={(event) => startResize(tile.id, event)}
									onResizeKeyDown={(event) => keyResize(tile.id, event)}
								>
									{renderTile(tile.id, {
										w: tile.w,
										h: tile.h,
										columns,
										single,
										editing,
									})}
								</BentoTile>
							))}
						</AnimatePresence>
					</section>
				</div>
			</SortableContext>
			<DragOverlay
				dropAnimation={{
					duration: duration[3],
					easing: `cubic-bezier(${ease.out.join(",")})`,
				}}
			>
				{activeTile ? (
					<BentoTileOverlay w={activeTile.w} h={activeTile.h}>
						{renderTile(activeTile.id, {
							w: activeTile.w,
							h: activeTile.h,
							columns,
							single,
							editing,
						})}
					</BentoTileOverlay>
				) : null}
			</DragOverlay>
		</DndContext>
	);
}
