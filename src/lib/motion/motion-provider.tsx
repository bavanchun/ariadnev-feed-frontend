import { LazyMotion, MotionConfig } from "motion/react";
import { type ReactNode, useEffect, useState } from "react";
import type { MotionPreference } from "./motion-cookie";
import { onMotionPreferenceChange } from "./motion-preference";

// Loaded after the first paint so the feature code stays out of the first bundle. Nothing
// animates on the first server-rendered paint, so nothing waits for it.
const loadFeatures = () =>
	import("./features").then((module) => module.default);

/**
 * Wraps the app for Motion. `strict` makes a stray `motion.*` component throw, so every
 * component uses the lazy `m.*` one. Under the in-app reduce setting every animation is
 * reduced; otherwise Motion follows the system setting.
 */
export function MotionProvider({
	initialPreference,
	children,
}: {
	initialPreference: MotionPreference;
	children: ReactNode;
}) {
	const [preference, setPreference] = useState(initialPreference);
	useEffect(() => onMotionPreferenceChange(setPreference), []);

	return (
		<LazyMotion features={loadFeatures} strict>
			<MotionConfig reducedMotion={preference === "reduce" ? "always" : "user"}>
				{children}
			</MotionConfig>
		</LazyMotion>
	);
}
