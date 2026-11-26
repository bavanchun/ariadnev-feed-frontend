import { useCallback, useEffect, useRef, useState } from "react";
import { BentoGrid } from "#/components/bento/bento-grid";
import type { BentoChange, BentoText } from "#/components/bento/bento-types";
import {
	addTile,
	hiddenIds,
	type Layout,
	type LayoutTile,
	sameLayout,
	sanitizeLayout,
} from "#/components/bento/model";
import { useIsomorphicLayoutEffect } from "#/components/charts/use-isomorphic-layout-effect";
import { Icon } from "#/components/icon/icon";
import { Button, IconButton } from "#/components/ui/actions";
import { useToast } from "#/components/ui/feedback/toast";
import { Menu, type MenuEntry } from "#/components/ui/overlays/menu";
import { Popover } from "#/components/ui/overlays/popover";
import { EmptyState } from "#/components/ui/states/empty-state";
import { m } from "#/i18n/paraglide/messages.js";
import { type HomeTileId, homeCatalogue, isHomeTileId } from "./catalogue";
import { HomeTile } from "./home-tile";
import type { HomeTileViews } from "./model";
import {
	clearSavedLayout,
	layoutStorageKey,
	readSavedLayout,
	writeSavedLayout,
} from "./persistence";
import { defaultLayout, type PresetId, presetIds, presets } from "./presets";
import { tileDefinitions } from "./tile-definitions";
import "./home.css";

const presetName: Record<PresetId, () => string> = {
	full: m.home_preset_full,
	balanced: m.home_preset_balanced,
	"repos-first": m.home_preset_repos_first,
	"news-first": m.home_preset_news_first,
	minimal: m.home_preset_minimal,
	vietnamese: m.home_preset_vietnamese,
};

export function tileName(id: string): string {
	return isHomeTileId(id) ? tileDefinitions[id].title() : id;
}

function bentoText(): BentoText {
	return {
		board: m.home_board(),
		move: m.home_move(),
		resize: m.home_resize(),
		remove: m.home_action_remove(),
		instructions: m.home_drag_instructions(),
		pickedUp: (name, position, total) =>
			m.home_drag_picked_up({ name, position, total }),
		movedTo: (name, position, total) =>
			m.home_drag_moved({ name, position, total }),
		dropped: (name, position, total) =>
			m.home_drag_dropped({ name, position, total }),
		cancelled: (name, position) => m.home_drag_cancelled({ name, position }),
		resized: (name, w, h) => m.home_resized({ name, w, h }),
	};
}

export type HomeBoardOptions = {
	/** False for a kit screen: edits stay on the page and never reach the device. */
	persist: boolean;
	/** Tells one saved layout from another on the same device. */
	storageScope?: string;
};

/**
 * The state of the home board: the layout, edit mode and every edit's side effects (saving on the
 * device, the Undo toast, what a screen reader hears, where focus goes).
 */
export function useHomeBoard({ persist, storageScope }: HomeBoardOptions) {
	const toast = useToast();
	const storageKey = layoutStorageKey(storageScope);
	const [layout, setLayout] = useState<Layout>(defaultLayout);
	const [editing, setEditing] = useState(false);
	const [message, setMessage] = useState("");
	const layoutRef = useRef(layout);
	layoutRef.current = layout;
	const editButton = useRef<HTMLButtonElement>(null);
	const moreButton = useRef<HTMLButtonElement>(null);
	const addButton = useRef<HTMLButtonElement>(null);
	const boardRef = useRef<HTMLDivElement>(null);

	// The server draws the default layout; the saved one applies before the browser's first
	// paint of it, and without animation.
	useIsomorphicLayoutEffect(() => {
		if (!persist) return;
		const saved = readSavedLayout(storageKey);
		if (saved) setLayout(saved);
	}, [persist, storageKey]);

	const announce = useCallback((text: string) => setMessage(text), []);

	const commit = useCallback(
		(next: Layout, reset = false) => {
			setLayout(next);
			if (!persist) return;
			if (reset) clearSavedLayout(storageKey);
			else writeSavedLayout(storageKey, next);
		},
		[persist, storageKey],
	);

	const editingRef = useRef(editing);
	editingRef.current = editing;
	const focusTile = useCallback((id: string | null) => {
		const target = id
			? boardRef.current?.querySelector<HTMLElement>(
					editingRef.current
						? `[data-focus-key="bento-remove:${id}"]`
						: `[data-id="${id}"] .bento-body a[href], [data-id="${id}"] .bento-body button`,
				)
			: null;
		(target ?? (editingRef.current ? addButton : editButton).current)?.focus();
	}, []);

	const undo = useCallback(
		(previous: Layout) => {
			const before = layoutRef.current;
			commit(previous);
			announce(m.home_undone());
			const back = previous.find(
				(tile) => !before.some((t) => t.id === tile.id),
			);
			// The Undo button left with its toast: focus moves to the tile that came back.
			requestAnimationFrame(() => focusTile(back?.id ?? null));
		},
		[commit, announce, focusTile],
	);

	const offerUndo = useCallback(
		(text: string, previous: Layout) =>
			toast(text, {
				action: { label: m.ui_overlays_undo(), run: () => undo(previous) },
			}),
		[toast, undo],
	);

	const onChange = useCallback(
		(next: LayoutTile[], change: BentoChange) => {
			commit(next);
			if (change.reason === "move") {
				announce(
					m.home_moved({
						name: tileName(change.id),
						pos: next.findIndex((tile) => tile.id === change.id) + 1,
						total: next.length,
					}),
				);
			}
		},
		[commit, announce],
	);

	const onRemove = useCallback(
		(id: string, next: LayoutTile[], previous: Layout) => {
			commit(next);
			offerUndo(m.home_removed({ name: tileName(id) }), previous);
		},
		[commit, offerUndo],
	);

	const applyPreset = useCallback(
		(id: PresetId) => {
			const previous = layoutRef.current;
			commit(sanitizeLayout(presets[id], homeCatalogue));
			offerUndo(m.home_preset_applied({ name: presetName[id]() }), previous);
		},
		[commit, offerUndo],
	);
	const resetLayout = useCallback(() => {
		const previous = layoutRef.current;
		commit([...defaultLayout], true);
		offerUndo(m.home_reset_done(), previous);
	}, [commit, offerUndo]);
	const addOne = useCallback(
		(id: HomeTileId) => {
			commit(addTile(layoutRef.current, homeCatalogue, id));
			announce(m.home_added({ name: tileName(id) }));
		},
		[commit, announce],
	);

	const leaveEditing = useCallback(() => {
		setEditing(false);
		announce(m.home_edit_off());
	}, [announce]);
	const toggleEditing = useCallback(() => {
		if (editingRef.current) {
			leaveEditing();
			editButton.current?.focus();
			return;
		}
		setEditing(true);
		announce(m.home_edit_on());
	}, [leaveEditing, announce]);

	// Escape leaves edit mode unless something else has taken it: a drag being cancelled or an
	// open menu or popover.
	useEffect(() => {
		if (!editing) return;
		const onKey = (event: KeyboardEvent) => {
			if (event.key !== "Escape" || event.defaultPrevented) return;
			// Something else owns this Escape: an open layer, or a tile being carried.
			if (
				document.querySelector(
					"dialog[open], [role=menu], [role=dialog], .bento-handle[aria-pressed=true]",
				)
			)
				return;
			event.preventDefault();
			leaveEditing();
			(moreButton.current?.offsetParent
				? moreButton
				: editButton
			).current?.focus();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [editing, leaveEditing]);

	// Entering edit mode puts focus on the first move handle.
	const wasEditing = useRef(false);
	useEffect(() => {
		if (editing && !wasEditing.current) {
			boardRef.current
				?.querySelector<HTMLElement>(".bento-handle")
				?.focus({ preventScroll: true });
		}
		wasEditing.current = editing;
	}, [editing]);

	return {
		layout,
		editing,
		message,
		announce,
		refs: { editButton, moreButton, addButton, boardRef },
		onChange,
		onRemove,
		applyPreset,
		resetLayout,
		addOne,
		leaveEditing,
		toggleEditing,
	};
}

export type HomeBoardController = ReturnType<typeof useHomeBoard>;

function presetEntries(board: HomeBoardController): MenuEntry[] {
	return [
		{ kind: "heading", label: m.home_presets_hint() },
		...presetIds.map((id) => ({
			label: presetName[id](),
			// The preset the board currently shows is ticked, as in the prototype.
			checked: sameLayout(board.layout, presets[id]),
			onCheckedChange: () => board.applyPreset(id),
		})),
	];
}

/** The Edit button, and on a phone the menu that holds the layout tools. */
export function HomeLayoutActions({ board }: { board: HomeBoardController }) {
	const { editing, refs } = board;
	const layoutMenu: MenuEntry[] = [
		{
			label: m.home_edit_layout(),
			icon: "edit",
			onSelect: board.toggleEditing,
		},
		{ kind: "separator" },
		...presetEntries(board),
	];
	return (
		<>
			<Button
				ref={refs.editButton}
				variant={editing ? "primary" : "secondary"}
				iconStart={editing ? "check" : "edit"}
				className="core-home__edit"
				aria-pressed={editing}
				onClick={board.toggleEditing}
			>
				{editing ? m.home_action_done() : m.home_action_edit()}
			</Button>
			<Menu
				label={m.home_layout_menu()}
				align="end"
				items={layoutMenu}
				trigger={
					<IconButton
						ref={refs.moreButton}
						icon="more-vertical"
						label={m.home_layout_menu()}
						variant="secondary"
						className="core-home__more"
					/>
				}
			/>
		</>
	);
}

/** The sticky bar of edit mode: Add, Presets, Reset and, on a phone, Done. */
export function HomeEditBar({ board }: { board: HomeBoardController }) {
	if (!board.editing) return null;
	const hidden = hiddenIds(board.layout, homeCatalogue).filter(isHomeTileId);
	return (
		<div
			className="core-editbar"
			role="toolbar"
			aria-label={m.home_edit_tools()}
		>
			<p className="core-editbar__hint">
				<Icon name="drag" size={16} />
				<span>{m.home_edit_hint()}</span>
			</p>
			<div className="core-editbar__tools">
				<Popover
					label={m.home_action_add()}
					trigger={
						<Button
							ref={board.refs.addButton}
							size="sm"
							iconStart="plus"
							variant="secondary"
						>
							{m.home_action_add()}
						</Button>
					}
				>
					<AddList hidden={hidden} onAdd={board.addOne} />
				</Popover>
				<Menu
					label={m.home_presets()}
					items={presetEntries(board)}
					trigger={
						<Button
							size="sm"
							iconStart="layout-dashboard"
							iconEnd="chevron-down"
							variant="secondary"
						>
							{m.home_presets()}
						</Button>
					}
				/>
				<Button
					size="sm"
					variant="ghost"
					iconStart="refresh"
					className="core-editbar__reset"
					aria-label={m.home_action_reset()}
					onClick={board.resetLayout}
				>
					<span>{m.home_action_reset()}</span>
				</Button>
				<Button
					size="sm"
					variant="primary"
					iconStart="check"
					className="core-editbar__done"
					onClick={() => {
						board.leaveEditing();
						board.refs.editButton.current?.focus();
					}}
				>
					{m.home_action_done()}
				</Button>
			</div>
		</div>
	);
}

function AddList({
	hidden,
	onAdd,
}: {
	hidden: HomeTileId[];
	onAdd: (id: HomeTileId) => void;
}) {
	if (hidden.length === 0) {
		return <p className="t-sm t-secondary">{m.home_add_empty()}</p>;
	}
	return (
		<ul className="core-addlist">
			{hidden.map((id) => (
				<li key={id}>
					<button
						type="button"
						className="core-addlist__item"
						onClick={() => onAdd(id)}
					>
						<Icon name={tileDefinitions[id].icon} size={16} />
						<span>{tileDefinitions[id].title()}</span>
						<Icon name="plus" size={14} />
					</button>
				</li>
			))}
		</ul>
	);
}

/** The grid, the empty board's invitation, and the polite live region for screen readers. */
export function HomeBoardView({
	board,
	views,
}: {
	board: HomeBoardController;
	views?: HomeTileViews;
}) {
	const isEmpty = board.layout.length === 0;
	return (
		<>
			<div ref={board.refs.boardRef} className="core-bento" hidden={isEmpty}>
				<BentoGrid
					catalogue={homeCatalogue}
					layout={board.layout}
					editing={board.editing}
					text={bentoText()}
					tileName={tileName}
					fitSingleColumn
					announce={board.announce}
					focusFallback={() => board.refs.addButton.current?.focus()}
					onChange={board.onChange}
					onRemove={board.onRemove}
					renderTile={(id, size) =>
						isHomeTileId(id) ? (
							<HomeTile id={id} size={size} views={views} />
						) : null
					}
				/>
			</div>
			{isEmpty ? (
				<div className="core-home__empty">
					<div className="card">
						<EmptyState
							icon="layout-dashboard"
							headingLevel="h2"
							title={m.home_empty_title()}
							text={m.home_empty_text()}
							actions={
								<>
									<Button
										variant="primary"
										iconStart="plus"
										onClick={() => {
											if (!board.editing) board.toggleEditing();
											requestAnimationFrame(() =>
												board.refs.addButton.current?.click(),
											);
										}}
									>
										{m.home_action_add()}
									</Button>
									<Button
										iconStart="layout-dashboard"
										onClick={() => board.applyPreset("full")}
									>
										{m.home_use_preset()}
									</Button>
								</>
							}
						/>
					</div>
				</div>
			) : null}
			<div className="sr-only" role="status" aria-live="polite">
				{board.message}
			</div>
		</>
	);
}
