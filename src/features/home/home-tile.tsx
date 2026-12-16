import { FeatureScreen } from "#/app/feature-screen";
import type { TileSize } from "#/components/bento/bento-types";
import { LiveIndicator } from "#/components/ui/display/live-indicator";
import { UnavailableState } from "#/components/ui/states/unavailable-state";
import type { HomeTileId } from "./catalogue";
import type { HomeTileViews } from "./model";
import { tileDefinitions } from "./tile-definitions";
import { tileFeatures } from "./tile-features";
import { TileFrame } from "./tile-frame";
import { useLiveStream } from "./tiles/live-stream";
import { renderTileBody } from "./tiles/render-body";
import { isTileView } from "./tiles/tile-view-guards";

function LiveUnavailableTile({
	title,
	feature,
}: {
	title: string;
	feature: (typeof tileDefinitions)["live"]["unavailable"];
}) {
	const stream = useLiveStream();
	return (
		<TileFrame title={title} aside={<LiveIndicator stream={stream} />}>
			<UnavailableState feature={feature} size="tile" />
		</TileFrame>
	);
}

/**
 * One tile's content. Data-backed tiles use `FeatureScreen` to load their view models; the live
 * tile has no view source and keeps its unavailable body while the stream context drives its
 * indicator. A kit screen passes `views` and draws the populated body straight from them.
 */
export function HomeTile({
	id,
	size,
	views,
}: {
	id: HomeTileId;
	size: TileSize;
	views?: HomeTileViews;
}) {
	const definition = tileDefinitions[id];
	if (views) return renderTileBody(id, views[id], size);
	if (id === "live")
		return (
			<LiveUnavailableTile
				title={definition.title()}
				feature={definition.unavailable}
			/>
		);
	const unavailable = (
		<TileFrame title={definition.title()}>
			<UnavailableState feature={definition.unavailable} size="tile" />
		</TileFrame>
	);
	return (
		<FeatureScreen
			feature={tileFeatures[id]}
			params={{ tile: id }}
			loading="list"
			unavailable={unavailable}
			render={(view) =>
				isTileView(id, view) ? renderTileBody(id, view, size) : unavailable
			}
		/>
	);
}
