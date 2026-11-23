// Motion values for code that animates through Motion. They equal the --dur-* and --ease-*
// tokens in src/styles/tokens.css, and tests/unit/motion-tokens.test.ts fails if they drift.

/** Durations in milliseconds. */
export const duration = {
	1: 120,
	2: 200,
	3: 320,
	4: 520,
} as const;

/** Easings as cubic-bezier control points, the form Motion accepts. */
export const ease = {
	out: [0.22, 1, 0.36, 1],
	inOut: [0.65, 0, 0.35, 1],
	in: [0.4, 0, 1, 1],
	spring: [0.34, 1.56, 0.64, 1],
} as const satisfies Record<string, readonly [number, number, number, number]>;
