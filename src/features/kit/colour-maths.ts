// Contrast maths for the colour table, the same sums the approved design's kit uses: WCAG
// relative luminance and contrast ratio over colours read from the live tokens.

export type Rgba = { r: number; g: number; b: number; a: number };

/** Reads `#rrggbb`, `#rgb` and functional `rgb` and `rgba` values; any other form (for example a mix) is unreadable. */
export function parseColour(value: string): Rgba | null {
	const text = value.trim();
	// The build shortens six-digit hex values to three digits where it can, so both forms are read.
	const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text);
	if (hex?.[1]) {
		const digits =
			hex[1].length === 3
				? [...hex[1]].map((digit) => digit + digit).join("")
				: hex[1];
		return {
			r: Number.parseInt(digits.slice(0, 2), 16),
			g: Number.parseInt(digits.slice(2, 4), 16),
			b: Number.parseInt(digits.slice(4, 6), 16),
			a: 1,
		};
	}
	const functional = /^rgba?\(([^)]+)\)$/i.exec(text);
	if (functional?.[1]) {
		const parts = functional[1]
			.split(/[\s,/]+/)
			.filter(Boolean)
			.map(Number.parseFloat);
		return {
			r: parts[0] ?? 0,
			g: parts[1] ?? 0,
			b: parts[2] ?? 0,
			a: parts[3] ?? 1,
		};
	}
	return null;
}

function luminance({ r, g, b }: Rgba): number {
	const channel = (value: number) => {
		const unit = value / 255;
		return unit <= 0.04045 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
	};
	return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: Rgba, b: Rgba): number {
	const l1 = luminance(a);
	const l2 = luminance(b);
	return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/** `#RRGGBB`, with the opacity appended when the colour is translucent. */
export function toHex(colour: Rgba | null): string {
	if (!colour) return "";
	const part = (value: number) =>
		Math.round(value).toString(16).padStart(2, "0");
	return (
		`#${part(colour.r)}${part(colour.g)}${part(colour.b)}`.toUpperCase() +
		(colour.a < 1 ? ` / ${Math.round(colour.a * 100)}%` : "")
	);
}
