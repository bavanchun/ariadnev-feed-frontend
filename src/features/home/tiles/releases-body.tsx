import { AppLink } from "#/app/app-link";
import type { TileSize } from "#/components/bento/bento-types";
import { m } from "#/i18n/paraglide/messages.js";
import type { ReleasesView } from "../model";
import { TileFrame } from "../tile-frame";
import { repoHref, VersionBadge } from "./figures";
import { itemHref, TileEmpty, useAgo } from "./tile-parts";
import { rowsThatFit, useContentBox } from "./use-content-box";

const refOf = (id: string) => {
	const [owner = "", name = ""] = id.split("/");
	return { owner, name };
};

export function ReleasesBody({
	view,
	size,
}: {
	view: ReleasesView;
	size: TileSize;
}) {
	const [ref, box] = useContentBox(size);
	const ago = useAgo();
	const items = view.items;
	let content = null;
	if (box && !items.length) {
		content = <TileEmpty icon="package" text={m.home_releases_empty()} />;
	} else if (box) {
		const first = items[0];
		if (first && box.w < 420 && box.h < 190) {
			content = (
				<div className="release-hero">
					<span className="release-hero__top">
						<AppLink className="t-repo" href={repoHref(refOf(first.repo))}>
							{first.repo}
						</AppLink>
						<span className="t-muted t-sm">{ago(first.publishedAt)}</span>
					</span>
					<span className="tile-big t-num">{first.version}</span>
					<AppLink
						className="release-hero__title"
						href={itemHref(first.id)}
						lang={first.lang}
					>
						{first.title}
					</AppLink>
				</div>
			);
		} else {
			content = (
				<ol className="tile-rows tile-rows--releases">
					{items.slice(0, rowsThatFit(box.h, 40, 1, 8)).map((item) => (
						<li key={item.id}>
							<AppLink
								className="tile-row"
								href={itemHref(item.id)}
								data-focus-key={`tile-rel:${item.id}`}
							>
								<span className="t-repo tile-row__name">{item.repo}</span>
								<VersionBadge version={item.version} />
								{box.w >= 520 ? (
									<span className="tile-row__title" lang={item.lang}>
										{item.title.replace(`${item.repo} `, "")}
									</span>
								) : null}
								<span className="tile-row__num t-muted">
									{ago(item.publishedAt)}
								</span>
							</AppLink>
						</li>
					))}
				</ol>
			);
		}
	}
	return (
		<TileFrame
			title={m.home_w_releases()}
			href="/feed?source=release"
			contentRef={ref}
		>
			{content}
		</TileFrame>
	);
}
