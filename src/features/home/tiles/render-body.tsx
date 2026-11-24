import type { ReactNode } from "react";
import type { TileSize } from "#/components/bento/bento-types";
import type { HomeTileId } from "../catalogue";
import type { HomeTileViews } from "../model";
import { DigestBody } from "./digest-body";
import { LanguagesBody } from "./languages-body";
import { LatestNewsBody } from "./latest-news-body";
import { LiveBody } from "./live-body";
import { PulseBody } from "./pulse-body";
import { ReleasesBody } from "./releases-body";
import { RisingBody } from "./rising-body";
import { SavedBody } from "./saved-body";
import { TopReposBody } from "./top-repos-body";
import { VietnameseBody } from "./vietnamese-body";

type Renderers = {
	[Id in HomeTileId]: (view: HomeTileViews[Id], size: TileSize) => ReactNode;
};

const renderers: Renderers = {
	pulse: (view, size) => <PulseBody view={view} size={size} />,
	"top-repos": (view, size) => <TopReposBody view={view} size={size} />,
	rising: (view, size) => <RisingBody view={view} size={size} />,
	"latest-news": (view, size) => <LatestNewsBody view={view} size={size} />,
	releases: (view, size) => <ReleasesBody view={view} size={size} />,
	languages: (view, size) => <LanguagesBody view={view} size={size} />,
	digest: (view, size) => <DigestBody view={view} size={size} />,
	vietnamese: (view, size) => <VietnameseBody view={view} size={size} />,
	saved: (view, size) => <SavedBody view={view} size={size} />,
	live: (view, size) => <LiveBody view={view} size={size} />,
};

/** Draws a tile's populated body from its view model. */
export function renderTileBody<Id extends HomeTileId>(
	id: Id,
	view: HomeTileViews[Id],
	size: TileSize,
): ReactNode {
	return (renderers[id] as (view: unknown, size: TileSize) => ReactNode)(
		view,
		size,
	);
}
