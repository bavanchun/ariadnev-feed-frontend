import { useRef, useState } from "react";
import { AppLink } from "#/app/app-link";
import type { TileSize } from "#/components/bento/bento-types";
import { useIsomorphicLayoutEffect } from "#/components/charts/use-isomorphic-layout-effect";
import { m } from "#/i18n/paraglide/messages.js";
import { number } from "#/lib/format";
import type { VietnameseView } from "../model";
import { TileFrame } from "../tile-frame";
import { itemHref, NewsRows, TileEmpty, useAgo } from "./tile-parts";
import { useContentBox } from "./use-content-box";

/** The width of the column that holds the story rows beside the list of feeds. */
function useWidth() {
	const ref = useRef<HTMLDivElement>(null);
	const [width, setWidth] = useState(0);
	useIsomorphicLayoutEffect(() => {
		const element = ref.current;
		if (!element) return;
		const read = () => setWidth(element.clientWidth);
		read();
		const observer = new ResizeObserver(read);
		observer.observe(element);
		return () => observer.disconnect();
	});
	return [ref, width] as const;
}

export function VietnameseBody({
	view,
	size,
}: {
	view: VietnameseView;
	size: TileSize;
}) {
	const [ref, box] = useContentBox(size);
	const [columnRef, columnWidth] = useWidth();
	const ago = useAgo();
	const items = view.items;
	let content = null;
	if (box && !items.length) {
		content = <TileEmpty icon="language" text={m.home_vi_empty()} />;
	} else if (box) {
		const first = items[0];
		if (first && box.w < 420 && box.h < 190) {
			content = (
				<>
					<AppLink
						className="vi-hero"
						href={itemHref(first.id)}
						data-focus-key={`tile-vi:${first.id}`}
					>
						<span className="vi-hero__title" lang="vi">
							{first.title}
						</span>
						<span className="tile-meta">
							{first.source} · {ago(first.publishedAt)}
						</span>
					</AppLink>
					<p className="tile-meta">
						{m.home_vi_count({
							items: number(items.length),
							feeds: number(view.feeds.length),
						})}
					</p>
				</>
			);
		} else if (box.w >= 560 && box.h >= 230) {
			content = (
				<div className="vi-cols">
					<div className="vi-cols__main" ref={columnRef}>
						{columnWidth ? (
							<NewsRows
								items={items}
								width={columnWidth}
								height={box.h}
								single={size.single}
							/>
						) : null}
					</div>
					<div className="vi-cols__side">
						<h3 className="tile-sub">{m.home_vi_feeds()}</h3>
						<ul className="vi-feeds">
							{view.feeds.map((feed) => (
								<li key={feed.name}>
									<span className="t-truncate">{feed.name}</span>
									<span className="t-num t-muted">
										{m.home_vi_per_day({
											n: number(feed.perDay, { maximumFractionDigits: 1 }),
										})}
									</span>
								</li>
							))}
						</ul>
					</div>
				</div>
			);
		} else {
			content = (
				<NewsRows
					items={items}
					width={box.w}
					height={box.h}
					single={size.single}
				/>
			);
		}
	}
	return (
		<TileFrame
			title={m.home_w_vietnamese()}
			href="/feed?lang=vi"
			contentRef={ref}
		>
			{content}
		</TileFrame>
	);
}
