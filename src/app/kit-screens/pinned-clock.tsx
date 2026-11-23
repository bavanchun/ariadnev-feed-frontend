import type { ReactNode } from "react";
import { ClockProvider, kitAnchorTime } from "../clock";

/** Every screen in the kit reads the prototype's moment, so relative times match the design. */
export function PinnedClock({ children }: { children: ReactNode }) {
	return <ClockProvider now={kitAnchorTime}>{children}</ClockProvider>;
}
