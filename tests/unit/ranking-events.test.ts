import { afterEach, describe, expect, it, vi } from "vitest";
import {
	createRankingEventsController,
	HIDDEN_CLOSE_DELAY_MS,
	INITIAL_RECONNECT_DELAY_MS,
	invalidateRankingQueries,
	jitterReconnectDelay,
	MAX_RECONNECT_DELAY_MS,
	nextReconnectDelay,
	rankingInvalidationKeys,
} from "#/app/live/use-ranking-events";

class FakeEventSource {
	readonly listeners = new Map<string, Set<EventListener>>();
	closed = false;

	addEventListener(type: string, listener: EventListener): void {
		const listeners = this.listeners.get(type) ?? new Set<EventListener>();
		listeners.add(listener);
		this.listeners.set(type, listeners);
	}

	close(): void {
		this.closed = true;
	}

	emit(type: string, event: Event = new Event(type)): void {
		for (const listener of this.listeners.get(type) ?? []) listener(event);
	}
}

class FakeVisibilityTarget {
	hidden = false;
	readonly listeners = new Set<EventListener>();

	addEventListener(_type: "visibilitychange", listener: EventListener): void {
		this.listeners.add(listener);
	}

	removeEventListener(
		_type: "visibilitychange",
		listener: EventListener,
	): void {
		this.listeners.delete(listener);
	}

	dispatch(): void {
		for (const listener of this.listeners)
			listener(new Event("visibilitychange"));
	}
}

afterEach(() => {
	vi.useRealTimers();
});

describe("ranking event stream lifecycle", () => {
	it("backs off from ten seconds to five minutes and applies jitter", () => {
		expect(nextReconnectDelay(INITIAL_RECONNECT_DELAY_MS)).toBe(20_000);
		expect(nextReconnectDelay(MAX_RECONNECT_DELAY_MS)).toBe(
			MAX_RECONNECT_DELAY_MS,
		);
		expect(jitterReconnectDelay(10_000, () => 0)).toBe(8_000);
		expect(jitterReconnectDelay(10_000, () => 0.5)).toBe(10_000);
		expect(jitterReconnectDelay(10_000, () => 1)).toBe(12_000);
	});

	it("closes after five hidden minutes and reopens as soon as visible", () => {
		vi.useFakeTimers();
		const visibility = new FakeVisibilityTarget();
		const sources: FakeEventSource[] = [];
		const paused: boolean[] = [];
		const stop = createRankingEventsController({
			createEventSource: () => {
				const source = new FakeEventSource();
				sources.push(source);
				return source;
			},
			visibilityTarget: visibility,
			onPublished: () => undefined,
			onPaused: (value) => paused.push(value),
		});
		expect(sources).toHaveLength(1);
		sources[0]?.emit("open");
		expect(paused.at(-1)).toBe(false);

		visibility.hidden = true;
		visibility.dispatch();
		vi.advanceTimersByTime(HIDDEN_CLOSE_DELAY_MS - 1);
		expect(sources[0]?.closed).toBe(false);
		vi.advanceTimersByTime(1);
		expect(sources[0]?.closed).toBe(true);
		expect(paused.at(-1)).toBe(true);

		visibility.hidden = false;
		visibility.dispatch();
		expect(sources).toHaveLength(2);
		stop();
		expect(visibility.listeners).toHaveLength(0);
	});

	it("invalidates rankings when visibility reopens after an ID-only opening missed a publication", () => {
		vi.useFakeTimers();
		const visibility = new FakeVisibilityTarget();
		const sources: FakeEventSource[] = [];
		const queryKey = vi.fn(
			async (_options: { queryKey: readonly unknown[] }) => undefined,
		);
		const queryClient = {
			invalidateQueries: queryKey,
		} as unknown as Parameters<typeof invalidateRankingQueries>[0];
		const stop = createRankingEventsController({
			createEventSource: () => {
				const source = new FakeEventSource();
				sources.push(source);
				return source;
			},
			visibilityTarget: visibility,
			onPublished: () => undefined,
			onReopened: () => invalidateRankingQueries(queryClient),
			onPaused: () => undefined,
		});

		// The server's ID-only opening frame dispatches no browser event.
		sources[0]?.emit("open");
		visibility.hidden = true;
		visibility.dispatch();
		vi.advanceTimersByTime(HIDDEN_CLOSE_DELAY_MS);
		// A publication happens while the tab is disconnected, so no event reaches this source.
		visibility.hidden = false;
		visibility.dispatch();
		expect(sources).toHaveLength(2);
		sources[1]?.emit("open");

		expect(queryKey).toHaveBeenCalledTimes(2);
		expect(queryKey.mock.calls.map(([options]) => options.queryKey)).toEqual(
			rankingInvalidationKeys(),
		);
		stop();
	});

	it("reopens after errors with the last event id and increasing delays", () => {
		vi.useFakeTimers();
		const visibility = new FakeVisibilityTarget();
		const sources: FakeEventSource[] = [];
		const urls: string[] = [];
		let published = 0;
		const stop = createRankingEventsController({
			createEventSource: (url) => {
				urls.push(url);
				const source = new FakeEventSource();
				sources.push(source);
				return source;
			},
			visibilityTarget: visibility,
			random: () => 0.5,
			onPublished: () => published++,
			onPaused: () => undefined,
		});
		sources[0]?.emit("open");
		sources[0]?.emit(
			"rankings-published",
			new MessageEvent("rankings-published", { lastEventId: "2026-12-16" }),
		);
		expect(published).toBe(1);
		sources[0]?.emit("error");
		expect(sources[0]?.closed).toBe(true);
		vi.advanceTimersByTime(INITIAL_RECONNECT_DELAY_MS - 1);
		expect(sources).toHaveLength(1);
		vi.advanceTimersByTime(1);
		expect(sources).toHaveLength(2);
		expect(urls[1]).toBe("/api/live/rankings?lastEventId=2026-12-16");

		sources[1]?.emit("error");
		vi.advanceTimersByTime(20_000 - 1);
		expect(sources).toHaveLength(2);
		vi.advanceTimersByTime(1);
		expect(sources).toHaveLength(3);
		stop();
	});

	it("honours the unavailable event deadline even when jitter would be shorter", () => {
		vi.useFakeTimers();
		const visibility = new FakeVisibilityTarget();
		const sources: FakeEventSource[] = [];
		const stop = createRankingEventsController({
			createEventSource: () => {
				const source = new FakeEventSource();
				sources.push(source);
				return source;
			},
			visibilityTarget: visibility,
			random: () => 0,
			onPublished: () => undefined,
			onPaused: () => undefined,
		});
		sources[0]?.emit("open");
		sources[0]?.emit(
			"unavailable",
			new MessageEvent("unavailable", { data: '{"retryAfter":120}' }),
		);
		expect(sources[0]?.closed).toBe(true);
		vi.advanceTimersByTime(120_000 - 1);
		expect(sources).toHaveLength(1);
		vi.advanceTimersByTime(1);
		expect(sources).toHaveLength(2);
		stop();
	});

	it("keeps the current backoff when Retry-After is shorter", () => {
		vi.useFakeTimers();
		const visibility = new FakeVisibilityTarget();
		const sources: FakeEventSource[] = [];
		const stop = createRankingEventsController({
			createEventSource: () => {
				const source = new FakeEventSource();
				sources.push(source);
				return source;
			},
			visibilityTarget: visibility,
			random: () => 0,
			onPublished: () => undefined,
			onPaused: () => undefined,
		});
		sources[0]?.emit("open");
		sources[0]?.emit(
			"unavailable",
			new MessageEvent("unavailable", { data: '{"retryAfter":5}' }),
		);
		vi.advanceTimersByTime(8_000 - 1);
		expect(sources).toHaveLength(1);
		vi.advanceTimersByTime(1);
		expect(sources).toHaveLength(2);
		stop();
	});

	it("uses the current jittered backoff when the unavailable event has no deadline", () => {
		vi.useFakeTimers();
		const visibility = new FakeVisibilityTarget();
		const sources: FakeEventSource[] = [];
		const stop = createRankingEventsController({
			createEventSource: () => {
				const source = new FakeEventSource();
				sources.push(source);
				return source;
			},
			visibilityTarget: visibility,
			random: () => 0,
			onPublished: () => undefined,
			onPaused: () => undefined,
		});
		sources[0]?.emit("open");
		sources[0]?.emit(
			"unavailable",
			new MessageEvent("unavailable", { data: "{}" }),
		);
		vi.advanceTimersByTime(8_000 - 1);
		expect(sources).toHaveLength(1);
		vi.advanceTimersByTime(1);
		expect(sources).toHaveLength(2);
		stop();
	});
});

describe("ranking event invalidation", () => {
	it("uses feature prefixes that cover every ranking and repository parameter", () => {
		const queryKey = vi.fn(
			async (_options: { queryKey: readonly unknown[] }) => undefined,
		);
		const queryClient = {
			invalidateQueries: queryKey,
		} as unknown as Parameters<typeof invalidateRankingQueries>[0];
		const keys = rankingInvalidationKeys();
		expect(keys).toEqual([
			["feature-screen", "rankings"],
			["feature-screen", "repositories"],
		]);
		invalidateRankingQueries(queryClient);
		expect(queryKey).toHaveBeenCalledTimes(2);
		expect(queryKey.mock.calls.map(([options]) => options.queryKey)).toEqual(
			keys,
		);
	});
});
