// The 404's chart: a star line that climbs and then drops off the bottom. The shape is the
// prototype's (screens/landing.js cliffArt), made from a seeded generator, so it is the same on
// every render of every page and on both sides of a comparison.

export const cliffBox = { width: 640, height: 300 } as const;
const left = 24;
const right = 600;
const top = 24;
const bottom = 236;
const points = 60;

/** The prototype's seeded generator (data.js rng). */
function seeded(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
		return state / 4294967296;
	};
}

const fixed = (value: number) => value.toFixed(1);

export type CliffLayout = {
	gridY: number[];
	axisY: number;
	line: string;
	fall: string;
	dots: { x: string; y: string }[];
	today: { x: number; top: number; bottom: number };
};

export function cliffLayout(): CliffLayout {
	const random = seeded(404);
	const raw: number[] = [];
	let value = 0;
	for (let i = 0; i < points; i++) {
		value += 0.4 + (i / points) ** 1.6 * 2.2 + (random() - 0.35) * 0.5;
		raw.push(value);
	}
	const low = raw[0] as number;
	const high = raw[points - 1] as number;
	const pts = raw.map((x, i) => [
		left + (i / (points - 1)) * (right - left),
		bottom - (0.16 + (0.7 * (x - low)) / (high - low)) * (bottom - top),
	]) as [number, number][];
	const line = pts
		.map(([x, y], i) => `${i ? "L" : "M"}${fixed(x)} ${fixed(y)}`)
		.join(" ");
	const [lastX, lastY] = pts[pts.length - 1] as [number, number];
	const fall = `M${fixed(lastX)} ${fixed(lastY)} L${fixed(lastX + 6)} ${fixed(lastY + 14)} L${fixed(lastX + 10)} ${cliffBox.height + 40}`;
	return {
		gridY: [0, 1, 2].map((k) => top + (k * (bottom - top)) / 3),
		axisY: bottom,
		line,
		fall,
		dots: pts
			.filter((_, i) => i % 6 === 0)
			.map(([x, y]) => ({ x: fixed(x), y: fixed(y) })),
		today: { x: right + 10, top: top - 6, bottom },
	};
}

export const cliffEdges = { left, right: right + 30 } as const;
