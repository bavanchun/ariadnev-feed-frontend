import { FeatureScreen } from "#/app/feature-screen";
import type { TileSize } from "#/components/bento/bento-types";
import { UnavailableState } from "#/components/ui/states/unavailable-state";
import type { HomeTileId } from "./catalogue";
import type { HomeTileViews } from "./model";
import { tileDefinitions } from "./tile-definitions";
import { tileFeatures } from "./tile-features";
import { TileFrame } from "./tile-frame";
import { renderTileBody } from "./tiles/render-body";
import { isTileView } from "./tiles/tile-view-guards";

/**
 * One tile's content. A live screen asks the API for the tile's data through `FeatureScreen`, which
 * shows the designed unavailable state until the API offers it and a source exists, and again
 * when the source returns something the tile cannot draw. A kit screen passes `views` and draws
 * the populated body straight from them.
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
