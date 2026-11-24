import type { ReactNode } from "react";
import type { Columns, Layout } from "./model";

/** The words the grid speaks: control names and what a screen reader hears while editing. */
export type BentoText = {
	board: string;
	move: string;
	resize: string;
	remove: string;
	/** Read once to a keyboard user who focuses a move handle. */
	instructions: string;
	pickedUp: (name: string, position: number, total: number) => string;
	movedTo: (name: string, position: number, total: number) => string;
	dropped: (name: string, position: number, total: number) => string;
	cancelled: (name: string, position: number) => string;
	resized: (name: string, columns: number, rows: number) => string;
};

export type BentoChange = {
	reason: "move" | "resize";
	id: string;
	previous: Layout;
};

/** What a tile body is told about the room it has. */
export type TileSize = {
	/** Columns and rows of the tile in the grid's current columns. */
	w: number;
	h: number;
	columns: Columns;
	/** True on the one-column phone grid, where a tile is as tall as its content. */
	single: boolean;
	editing: boolean;
};

export type TileRenderer = (id: string, size: TileSize) => ReactNode;
