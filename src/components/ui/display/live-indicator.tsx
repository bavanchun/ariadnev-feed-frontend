import { useEffect, useRef } from "react";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import "./display.css";

/** A source of ticks: a stream the screen is really subscribed to. */
export type LiveStream = {
	/** Calls `onTick` for each event; returns the function that stops listening. */
	subscribe: (onTick: () => void) => () => void;
	paused?: boolean;
};

/**
 * A dot with one ripple per tick and a label. It renders only when a real stream is passed in:
 * with nothing live to show, showing "live" would be a lie, so it renders nothing.
 */
export function LiveIndicator({
	stream,
	label,
}: {
	stream?: LiveStream;
	label?: string;
}) {
	const dot = useRef<HTMLSpanElement>(null);
	const subscribe = stream?.subscribe;

	useEffect(() => {
		if (!subscribe) return;
		const stop = subscribe(() => {
			const element = dot.current;
			if (!element) return;
			// Restart the ripple when ticks come faster than it plays.
			element.classList.remove("is-tick");
			void element.offsetWidth;
			element.classList.add("is-tick");
		});
		return () => {
			stop();
		};
	}, [subscribe]);

	if (!stream) return null;
	const paused = stream.paused === true;
	return (
		<span className={cn("live", paused && "is-paused")}>
			<span ref={dot} className="live__dot" aria-hidden="true" />
			<span>
				{paused
					? m.ui_display_live_paused()
					: (label ?? m.ui_display_live_on())}
			</span>
		</span>
	);
}
