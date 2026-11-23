import { useReducedMotionConfig } from "motion/react";

/**
 * True when motion is reduced, by the system setting or by the in-app setting that
 * MotionProvider passes to Motion. Components that animate with Motion read it to skip the
 * movement; CSS animations collapse through the duration tokens instead.
 */
export function useMotionReduced(): boolean {
	return useReducedMotionConfig() === true;
}
