import type { ReactNode } from "react";
import { AppLink } from "#/app/app-link";
import { useNow } from "#/app/clock";
import type { TileSize } from "#/components/bento/bento-types";
import { Icon } from "#/components/icon/icon";
import type { IconName } from "#/components/icon/icon-names";
import { cn } from "#/lib/cn";
import { relative } from "#/lib/format";
import type { StoryRow } from "../model";
import { LangBadge } from "./figures";
import { nominalContentHeight, rowsThatFit } from "./use-content-box";

/** What a tile says when it has nothing to list. */
export function TileEmpty({
	icon,
	text,
	action,
}: {
	icon: IconName;
	text: string;
	action?: ReactNode;
}) {
	return (
		<div className="tile-empty">
			<Icon name={icon} size={22} />
			<p>{text}</p>
			{action}
		</div>
	);
}

/** How long ago a story came out, against the screen's clock. */
export function useAgo() {
	const now = useNow();
	return (value: string) => relative(value, { now });
}

/** The page a feed item opens. */
export const itemHref = (id: string) => `/feed/${encodeURIComponent(id)}`;

const oneLineRow = 58;
const twoLineRow = 76;

/**
 * How many story rows a tile on `rows` grid rows shows on the one-column phone grid. A tile there
 * takes the height of what it shows, so the count follows from its rows alone and never from a
 * measure: the server draws the same rows the browser keeps.
 */
export function singleColumnNewsCount(rows: number) {
	return rowsThatFit(nominalContentHeight(rows), twoLineRow, 1, 12);
}

/**
 * Story rows: source, language and age over the title. Titles get two lines on wide tiles and on
 * the one-column phone grid, where the tile takes the height of what it shows.
 *
 * Before the tile is measured (`room` is null, as on the server) the rows suit the multi-column
 * grid, where the tile's rows fix its height. The stylesheet turns them into the phone grid's
 * two-line rows and hides those past `singleColumnNewsCount`, so the page has its final height
 * at the first paint at every width.
 */
export function NewsRows({
	items,
	size,
	room,
}: {
	items: readonly StoryRow[];
	size: TileSize;
	/** The measured room for the rows; null until the browser has measured the tile. */
	room: { w: number; h: number } | null;
}) {
	const ago = useAgo();
	const singleCount = singleColumnNewsCount(size.h);
	let two = false;
	let count: number;
	if (!room) {
		count = rowsThatFit(nominalContentHeight(size.h), oneLineRow, 1, 12);
	} else if (size.single && !size.editing) {
		two = true;
		count = singleCount;
	} else {
		two = room.w >= 640 || size.single;
		count = rowsThatFit(room.h, two ? twoLineRow : oneLineRow, 1, 12);
	}
	return (
		<ol
			className={cn(
				"tile-news",
				two && "is-two-line",
				!room && "is-unmeasured",
			)}
		>
			{items.slice(0, count).map((item, index) => (
				<li
					key={item.id}
					className={
						!room && index >= singleCount ? "is-beyond-single" : undefined
					}
				>
					<AppLink
						className="tile-news__row"
						href={itemHref(item.id)}
						data-key={item.id}
						data-focus-key={`tile-news:${item.id}`}
					>
						<span className="tile-news__meta">
							<span className="tile-news__src">{item.source}</span>
							<LangBadge lang={item.lang} />
							<span className="t-muted" suppressHydrationWarning>
								{ago(item.publishedAt)}
							</span>
						</span>
						<span className="tile-news__title" lang={item.lang}>
							{item.title}
						</span>
					</AppLink>
				</li>
			))}
		</ol>
	);
}
