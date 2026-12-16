import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { featureScreenKey } from "#/app/feature-screen-core";
import type { LiveStream } from "#/components/ui/display/live-indicator";

export const INITIAL_RECONNECT_DELAY_MS = 10_000;
export const MAX_RECONNECT_DELAY_MS = 5 * 60_000;
export const HIDDEN_CLOSE_DELAY_MS = 5 * 60_000;

const JITTER_RATIO = 0.2;
const MAX_TIMER_DELAY_MS = 2_147_483_647;

export function nextReconnectDelay(delay: number): number {
	return Math.min(delay * 2, MAX_RECONNECT_DELAY_MS);
}

export function jitterReconnectDelay(
	delay: number,
	random: () => number = Math.random,
): number {
	const jitter = 1 - JITTER_RATIO + random() * JITTER_RATIO * 2;
	return Math.min(MAX_RECONNECT_DELAY_MS, Math.round(delay * jitter));
}

/** Prefixes matching all parameter variants of both published ranking views. */
export function rankingInvalidationKeys(): readonly (readonly unknown[])[] {
	return [
		featureScreenKey("rankings").slice(0, 2),
		featureScreenKey("repositories").slice(0, 2),
	];
}

export function invalidateRankingQueries(
	queryClient: Pick<QueryClient, "invalidateQueries">,
): void {
	for (const queryKey of rankingInvalidationKeys())
		void queryClient.invalidateQueries({ queryKey });
}

type StreamEventSource = {
	addEventListener: (type: string, listener: EventListener) => void;
	close: () => void;
};
type VisibilityTarget = Pick<Document, "hidden"> & {
	addEventListener: (type: "visibilitychange", listener: EventListener) => void;
	removeEventListener: (
		type: "visibilitychange",
		listener: EventListener,
	) => void;
};

export type RankingEventsControllerOptions = {
	createEventSource: (url: string) => StreamEventSource;
	visibilityTarget: VisibilityTarget;
	setTimer?: typeof setTimeout;
	clearTimer?: typeof clearTimeout;
	random?: () => number;
	onPublished: (event: Event) => void;
	onReopened?: () => void;
	onPaused: (paused: boolean) => void;
};

function streamUrl(lastEventId: string | null): string {
	if (!lastEventId) return "/api/live/rankings";
	const query = new URLSearchParams({ lastEventId });
	return `/api/live/rankings?${query}`;
}

/** The reconnect and visibility lifecycle, kept independent of React for focused testing. */
export function createRankingEventsController({
	createEventSource,
	visibilityTarget,
	setTimer = setTimeout,
	clearTimer = clearTimeout,
	random = Math.random,
	onPublished,
	onReopened,
	onPaused,
}: RankingEventsControllerOptions): () => void {
	let source: StreamEventSource | null = null;
	let lastEventId: string | null = null;
	let reconnectDelay = INITIAL_RECONNECT_DELAY_MS;
	let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
	let hiddenTimer: ReturnType<typeof setTimeout> | undefined;
	let hiddenTooLong = false;
	let stopped = false;
	let openedOnce = false;

	const clearReconnectTimer = () => {
		if (reconnectTimer === undefined) return;
		clearTimer(reconnectTimer);
		reconnectTimer = undefined;
	};

	const closeSource = () => {
		if (!source) return;
		source.close();
		source = null;
		onPaused(true);
	};

	const scheduleReconnect = (minimumDelay = 0) => {
		if (reconnectTimer !== undefined || hiddenTooLong) return;
		const baseDelay = Math.max(reconnectDelay, minimumDelay);
		const delay = Math.max(
			minimumDelay,
			jitterReconnectDelay(baseDelay, random),
		);
		reconnectDelay = nextReconnectDelay(baseDelay);
		const deadline = Date.now() + delay;
		const reconnect = () => {
			const remaining = deadline - Date.now();
			if (remaining > 0) {
				reconnectTimer = setTimer(
					reconnect,
					Math.min(remaining, MAX_TIMER_DELAY_MS),
				);
				return;
			}
			reconnectTimer = undefined;
			openSource();
		};
		reconnectTimer = setTimer(reconnect, Math.min(delay, MAX_TIMER_DELAY_MS));
	};

	const openSource = () => {
		if (stopped || hiddenTooLong || source) return;
		const current = createEventSource(streamUrl(lastEventId));
		source = current;
		onPaused(true);
		current.addEventListener("open", () => {
			if (source !== current) return;
			if (openedOnce) onReopened?.();
			else openedOnce = true;
			reconnectDelay = INITIAL_RECONNECT_DELAY_MS;
			onPaused(false);
		});
		current.addEventListener("rankings-published", (event) => {
			if (source !== current) return;
			const eventId = (event as MessageEvent).lastEventId;
			if (eventId) lastEventId = eventId;
			onPublished(event);
		});
		current.addEventListener("error", () => {
			if (source !== current) return;
			closeSource();
			scheduleReconnect();
		});
		current.addEventListener("unavailable", (event) => {
			if (source !== current) return;
			let retryAfter = 0;
			try {
				const data = JSON.parse((event as MessageEvent).data) as {
					retryAfter?: unknown;
				};
				if (
					typeof data.retryAfter === "number" &&
					Number.isSafeInteger(data.retryAfter) &&
					data.retryAfter >= 0
				)
					retryAfter = data.retryAfter * 1000;
			} catch {
				// Invalid event data uses the normal reconnect backoff.
			}
			closeSource();
			scheduleReconnect(retryAfter);
		});
	};

	const handleVisibilityChange: EventListener = () => {
		if (visibilityTarget.hidden) {
			if (hiddenTimer !== undefined) clearTimer(hiddenTimer);
			hiddenTimer = setTimer(() => {
				hiddenTimer = undefined;
				hiddenTooLong = true;
				clearReconnectTimer();
				closeSource();
			}, HIDDEN_CLOSE_DELAY_MS);
			return;
		}

		if (hiddenTimer !== undefined) {
			clearTimer(hiddenTimer);
			hiddenTimer = undefined;
		}
		if (hiddenTooLong) {
			hiddenTooLong = false;
			clearReconnectTimer();
		}
		if (!source && reconnectTimer === undefined) openSource();
	};

	visibilityTarget.addEventListener("visibilitychange", handleVisibilityChange);
	if (visibilityTarget.hidden) onPaused(true);
	else openSource();

	return () => {
		if (stopped) return;
		stopped = true;
		visibilityTarget.removeEventListener(
			"visibilitychange",
			handleVisibilityChange,
		);
		clearReconnectTimer();
		if (hiddenTimer !== undefined) clearTimer(hiddenTimer);
		hiddenTimer = undefined;
		closeSource();
	};
}

function motionIsReduced(): boolean {
	return (
		document.documentElement.dataset.motion === "reduce" ||
		(typeof window.matchMedia === "function" &&
			window.matchMedia("(prefers-reduced-motion: reduce)").matches)
	);
}

/** Opens one same-origin EventSource while the API advertises live ranking updates. */
export function useRankingEvents(enabled: boolean): LiveStream | undefined {
	const queryClient = useQueryClient();
	const subscribers = useRef(new Set<() => void>());
	const [paused, setPaused] = useState(true);
	const subscribe = useCallback((onTick: () => void) => {
		subscribers.current.add(onTick);
		return () => subscribers.current.delete(onTick);
	}, []);
	const onPublished = useCallback(
		(_event: Event) => {
			invalidateRankingQueries(queryClient);
			if (motionIsReduced()) return;
			for (const onTick of subscribers.current) onTick();
		},
		[queryClient],
	);

	useEffect(() => {
		if (!enabled) {
			setPaused(true);
			return;
		}
		const stop = createRankingEventsController({
			createEventSource: (url) => new EventSource(url),
			visibilityTarget: document,
			onPublished,
			onReopened: () => invalidateRankingQueries(queryClient),
			onPaused: setPaused,
		});
		return stop;
	}, [enabled, onPublished, queryClient]);

	return useMemo(
		() => (enabled ? { subscribe, paused } : undefined),
		[enabled, paused, subscribe],
	);
}
