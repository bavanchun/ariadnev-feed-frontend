import type { CSSProperties } from "react";
import { AppLink } from "#/app/app-link";
import type { TileSize } from "#/components/bento/bento-types";
import { m } from "#/i18n/paraglide/messages.js";
import { number } from "#/lib/format";
import type { SavedView } from "../model";
import { TileFrame } from "../tile-frame";
import { Gain, RepoName, repoHref, Spark } from "./figures";
import { TileEmpty } from "./tile-parts";
import { rowsThatFit, useContentBox } from "./use-content-box";

const GAP = 12;
const CARD = 64;
const MIN_SPARK = 20;

export function SavedBody({ view, size }: { view: SavedView; size: TileSize }) {
	const [ref, box] = useContentBox(size);
	const repos = view.repos;
	let content = null;
	if (box && !repos.length) {
		content = (
			<TileEmpty
				icon="bookmark"
				text={m.home_saved_empty()}
				action={
					<AppLink href="/rankings" className="tile-link">
						{m.home_saved_browse()}
					</AppLink>
				}
			/>
		);
	} else if (box && box.w >= 520) {
		// A grid of cards sized to the tile: every card shows today's gain and a 30-day line
		// tall enough to use the height, so nothing is clipped and no half of the tile sits empty.
		const { w, h } = box;
		const perRow = Math.max(
			1,
			Math.min(repos.length, Math.floor((w + GAP) / 168)),
		);
		const fitLines = Math.max(
			1,
			Math.floor((h + GAP) / (CARD + MIN_SPARK + GAP)),
		);
		const lines = Math.min(fitLines, Math.ceil(repos.length / perRow));
		const shown = repos.slice(0, perRow * lines);
		const more = repos.length - shown.length;
		const spare = h - (more > 0 ? 24 : 0) - lines * CARD - (lines - 1) * GAP;
		const sparkHeight = Math.max(
			MIN_SPARK,
			Math.min(48, Math.floor(spare / lines)),
		);
		const sparkWidth = Math.max(
			80,
			Math.floor((w - GAP * (perRow - 1)) / perRow) - 24,
		);
		content = (
			<>
				<ul
					className="saved-grid"
					style={{ "--saved-cols": String(perRow) } as CSSProperties}
				>
					{shown.map((row) => (
						<li key={`${row.repo.owner}/${row.repo.name}`}>
							<AppLink
								href={repoHref(row.repo)}
								className="saved-card"
								data-focus-key={`tile-saved:${row.repo.owner}/${row.repo.name}`}
							>
								<RepoName repo={row.repo} className="saved-card__name" />
								<span className="saved-card__row">
									<Gain value={row.gainToday} />
									<span className="t-muted">{m.home_saved_today()}</span>
								</span>
								<Spark
									values={row.spark}
									width={sparkWidth}
									height={sparkHeight}
								/>
							</AppLink>
						</li>
					))}
				</ul>
				{more > 0 ? (
					<p className="tile-meta">{m.home_saved_more({ n: number(more) })}</p>
				) : null}
			</>
		);
	} else if (box) {
		const count = rowsThatFit(box.h, 40, 1, 10);
		content = (
			<>
				<ol className={box.w >= 420 ? "tile-rows has-spark" : "tile-rows"}>
					{repos.slice(0, count).map((row) => (
						<li key={`${row.repo.owner}/${row.repo.name}`}>
							<AppLink
								className="tile-row"
								href={repoHref(row.repo)}
								data-focus-key={`tile-saved:${row.repo.owner}/${row.repo.name}`}
							>
								<RepoName repo={row.repo} className="tile-row__name" />
								{box.w >= 420 ? (
									<span className="tile-row__spark">
										<Spark values={row.spark} width={64} height={22} />
									</span>
								) : null}
								<Gain value={row.gainToday} className="tile-row__num" />
							</AppLink>
						</li>
					))}
				</ol>
				{repos.length > count ? (
					<p className="tile-meta">
						{m.home_saved_more({ n: number(repos.length - count) })}
					</p>
				) : null}
			</>
		);
	}
	return (
		<TileFrame
			title={m.home_w_saved()}
			href={repos.length ? "/saved" : undefined}
			contentRef={ref}
		>
			{content}
		</TileFrame>
	);
}
