import type { TileSize } from "#/components/bento/bento-types";
import { m } from "#/i18n/paraglide/messages.js";
import type { LatestNewsView } from "../model";
import { TileFrame } from "../tile-frame";
import { NewsRows } from "./tile-parts";
import { useContentBox } from "./use-content-box";

export function LatestNewsBody({
	view,
	size,
}: {
	view: LatestNewsView;
	size: TileSize;
}) {
	// The rows are drawn before the tile is measured as well, so the server's HTML holds them.
	const [ref, box] = useContentBox(size);
	return (
		<TileFrame title={m.home_w_latest_news()} href="/feed" contentRef={ref}>
			<NewsRows items={view.items} size={size} room={box} />
		</TileFrame>
	);
}
