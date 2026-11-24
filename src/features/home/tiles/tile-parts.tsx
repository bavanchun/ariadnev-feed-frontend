import type { ReactNode } from "react";
import { AppLink } from "#/app/app-link";
import { useNow } from "#/app/clock";
import { Icon } from "#/components/icon/icon";
import type { IconName } from "#/components/icon/icon-names";
import { cn } from "#/lib/cn";
import { relative } from "#/lib/format";
import type { StoryRow } from "../model";
import { LangBadge } from "./figures";
import { rowsThatFit } from "./use-content-box";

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
export const itemHref = (id: string) => `/feed?item=${encodeURIComponent(id)}`;

/**
 * Story rows: source, language and age over the title. Titles get two lines on wide tiles and on
 * the one-column phone grid, where the tile takes the height of what it shows.
 */
export function NewsRows({
	items,
	width,
	height,
	single,
}: {
	items: readonly StoryRow[];
	width: number;
	height: number;
	single: boolean;
}) {
	const ago = useAgo();
	const two = width >= 640 || single;
	const count = rowsThatFit(height, two ? 76 : 58, 1, 12);
	return (
		<ol className={cn("tile-news", two && "is-two-line")}>
			{items.slice(0, count).map((item) => (
				<li key={item.id}>
					<AppLink
						className="tile-news__row"
						href={itemHref(item.id)}
						data-key={item.id}
						data-focus-key={`tile-news:${item.id}`}
					>
						<span className="tile-news__meta">
							<span className="tile-news__src">{item.source}</span>
							<LangBadge lang={item.lang} />
							<span className="t-muted">{ago(item.publishedAt)}</span>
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
