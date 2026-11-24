import { createContext, useContext } from "react";
import type { LiveStream } from "#/components/ui/display/live-indicator";

/**
 * The stream a live tile is subscribed to. Without one the tile shows no live dot, because
 * "live" without a real stream would be untrue; a kit screen supplies one that never ticks.
 */
export const LiveStreamContext = createContext<LiveStream | undefined>(
	undefined,
);

export const useLiveStream = () => useContext(LiveStreamContext);
