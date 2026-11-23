import {
	createContext,
	createElement,
	type ReactNode,
	useContext,
	useEffect,
	useState,
} from "react";

/**
 * The moment every sample screen is drawn at: 23 November 2026, 08:30 in Ho Chi Minh City. The
 * approved design shows relative times ("5 minutes ago") against it, so the kit's frame pins
 * the clock here and both sides of a comparison read the same words.
 */
export const kitAnchorTime = new Date("2026-11-23T08:30:00+07:00");

const ClockContext = createContext<Date | null>(null);

const refreshMs = 60_000;

/**
 * Provides "now" to relative-time text. With a `now` it is pinned to that moment (the kit's
 * frame does this); without one it is the real time, refreshed every minute once the page is
 * running, so a screen left open does not go stale.
 */
export function ClockProvider({
	now,
	children,
}: {
	now?: Date;
	children: ReactNode;
}) {
	return createElement(ClockContext.Provider, { value: now ?? null }, children);
}

/** The current moment: the pinned one inside a pinned `ClockProvider`, otherwise the real time. */
export function useNow(): Date {
	const pinned = useContext(ClockContext);
	// The first render keeps the time it started with. The server's own moment is not known to the
	// browser, so text that shows this time marks itself `suppressHydrationWarning`.
	const [real, setReal] = useState(() => new Date());
	useEffect(() => {
		if (pinned) return;
		const timer = setInterval(() => setReal(new Date()), refreshMs);
		return () => clearInterval(timer);
	}, [pinned]);
	return pinned ?? real;
}
