import type { ReactNode } from "react";

/** Folds a text for matching: no accents, `đ` as `d`, lower case. */
export function fold(text: string): string {
	return text
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.replace(/đ/g, "d")
		.replace(/Đ/g, "D")
		.toLowerCase();
}

/** The words of a query, folded. */
export const tokensOf = (query: string): string[] =>
	fold(query).split(/\s+/).filter(Boolean);

/**
 * The text with every match of a query word wrapped in `<mark>`. Matching ignores accents, and
 * the marks sit on the original characters.
 */
export function Highlight({
	text,
	query,
}: {
	text: string;
	query: string;
}): ReactNode {
	const tokens = tokensOf(query);
	const chars = Array.from(text);
	if (tokens.length === 0) return text;
	let folded = "";
	const origin: number[] = [];
	chars.forEach((char, index) => {
		const part = fold(char);
		for (let k = 0; k < part.length; k++) {
			folded += part[k];
			origin.push(index);
		}
	});
	const hit = new Array<boolean>(chars.length).fill(false);
	for (const token of tokens) {
		let from = 0;
		let at = folded.indexOf(token, from);
		while (at >= 0) {
			for (let k = at; k < at + token.length; k++)
				hit[origin[k] as number] = true;
			from = at + token.length;
			at = folded.indexOf(token, from);
		}
	}
	const parts: ReactNode[] = [];
	let buffer = "";
	let on = false;
	const flush = () => {
		if (buffer)
			parts.push(on ? <mark key={parts.length}>{buffer}</mark> : buffer);
		buffer = "";
	};
	chars.forEach((char, index) => {
		if (hit[index] !== on) {
			flush();
			on = hit[index] as boolean;
		}
		buffer += char;
	});
	flush();
	return <>{parts}</>;
}
