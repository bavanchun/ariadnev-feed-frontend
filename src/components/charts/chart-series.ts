// Series colours and the shape a chart takes its data in. Colours are the design's data hues,
// read through tokens, so a chart re-themes inside any `data-theme` scope without a re-render.

/** The six data hues of the design: 0 neutral, 1 cyan, 2 lime, 3 amber, 4 rose, 5 violet. */
export type PaletteIndex = 0 | 1 | 2 | 3 | 4 | 5;

/**
 * Cyan, amber, violet, then neutral. Lime and rose mean increase and decrease, so they never
 * identify a series; the neutral fourth series is told apart by its dash and its label.
 */
export const seriesOrder = [1, 3, 5, 0] as const satisfies PaletteIndex[];

/** The dash of the neutral series: 6 on, 6 off. */
export const dashPattern = "6 6";

/** The CSS colour of a palette index. */
export function paletteColour(index: PaletteIndex): string {
	return `var(--data-${index})`;
}

/** The palette index of the series at `position`, following the series order. */
export function seriesPalette(position: number): PaletteIndex {
	return seriesOrder[position % seriesOrder.length] ?? 1;
}

/** The CSS colour of the series at `position`, following the series order. */
export function seriesColour(position: number): string {
	return paletteColour(seriesPalette(position));
}

/** A series as a caller gives it. */
export type SeriesInput = {
	name: string;
	values: readonly number[];
	/** A palette index; the series order decides when it is left out. */
	colour?: PaletteIndex;
	/** Overrides the default, which dashes the neutral series when there are several. */
	dash?: boolean;
};

export type Series = {
	name: string;
	values: readonly number[];
	palette: PaletteIndex;
	colour: string;
	dash: boolean;
};

/** Gives every series its colour and dash: a neutral series among several is dashed. */
export function resolveSeries(list: readonly SeriesInput[]): Series[] {
	const several = list.length > 1;
	return list.map((series, position) => {
		const palette = series.colour ?? seriesPalette(position);
		return {
			name: series.name,
			values: series.values,
			palette,
			colour: paletteColour(palette),
			dash: series.dash ?? (several && palette === 0),
		};
	});
}
