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
	const [ref, box] = useContentBox(size);
	return (
		<TileFrame title={m.home_w_latest_news()} href="/feed" contentRef={ref}>
			{box ? (
				<NewsRows
					items={view.items}
					width={box.w}
					height={box.h}
					single={size.single}
				/>
			) : null}
		</TileFrame>
	);
}
