import { AppLink } from "#/app/app-link";
import type { TileSize } from "#/components/bento/bento-types";
import { Icon } from "#/components/icon/icon";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { number } from "#/lib/format";
import type { RisingRepo, RisingView } from "../model";
import { TileFrame } from "../tile-frame";
import {
	changeClass,
	Gain,
	pct,
	RankChange,
	RepoName,
	repoHref,
	Spark,
} from "./figures";
import { rowsThatFit, useContentBox } from "./use-content-box";

/** "Rising" is growth by rate over 7 days, while the weekly rank follows stars gained, so a
 * small repository can rise fast and still drop places: the tile says both, in words. */
function WeekRankLine({ row, sampled }: { row: RisingRepo; sampled: number }) {
	if (!row.previousRank || !row.rank) return null;
	const moved = row.previousRank - row.rank;
	return (
		<span className="tile-meta rising-rank">
			{m.home_rising_rank_pre()}{" "}
			<span className={cn("rising-rank__move", changeClass(moved))}>
				<Icon
					name={moved > 0 ? "arrow-up" : moved < 0 ? "arrow-down" : "minus"}
					size={12}
				/>
				<span className="t-num">
					{moved ? `#${row.previousRank} → #${row.rank}` : `#${row.rank}`}
				</span>
			</span>{" "}
			{moved < 0
				? m.home_rising_rank_post_down({ n: number(sampled) })
				: m.home_rising_rank_post({ n: number(sampled) })}
		</span>
	);
}

export function RisingBody({
	view,
	size,
}: {
	view: RisingView;
	size: TileSize;
}) {
	const [ref, box] = useContentBox(size);
	let content = null;
	if (box && view.repos[0]) {
		const { w, h } = box;
		const first = view.repos[0];
		if (h < 190 && w < 560) {
			content = (
				<AppLink
					className="rising-hero"
					href={repoHref(first.repo)}
					data-focus-key={`tile-rising:${first.repo.owner}/${first.repo.name}`}
				>
					<RepoName repo={first.repo} className="rising-hero__name" />
					<span className="rising-hero__row">
						<span className={cn("tile-big t-num", changeClass(first.growth))}>
							{pct(first.growth)}
						</span>
						{h >= 130 && w >= 240 ? (
							<Spark
								values={first.spark}
								width={Math.min(140, w - 150)}
								height={30}
							/>
						) : null}
					</span>
					<span className="tile-meta">
						<Gain value={first.gain} /> {m.home_rising_meta_post()}
					</span>
					<WeekRankLine row={first} sampled={view.sampled} />
				</AppLink>
			);
		} else {
			// One row is kept for the note that explains the rank arrows.
			const count = Math.max(2, rowsThatFit(h, 40, 3, 11) - 1);
			content = (
				<>
					<ol
						className={cn(
							"tile-rows tile-rows--rising",
							w >= 420 && "has-spark",
						)}
					>
						{view.repos.slice(0, count).map((row) => (
							<li key={`${row.repo.owner}/${row.repo.name}`}>
								<AppLink
									className="tile-row"
									href={repoHref(row.repo)}
									data-focus-key={`tile-rising:${row.repo.owner}/${row.repo.name}`}
								>
									<RepoName repo={row.repo} className="tile-row__name" />
									{w >= 420 ? (
										<span className="tile-row__spark">
											<Spark values={row.spark} width={64} height={22} />
										</span>
									) : null}
									<span
										className={cn(
											"tile-row__num t-num",
											changeClass(row.growth),
										)}
									>
										{pct(row.growth)}
									</span>
									<RankChange
										rank={row.rank}
										previous={row.previousRank}
										period="week"
									/>
								</AppLink>
							</li>
						))}
					</ol>
					<p className="tile-meta">
						{m.home_rising_note({ n: number(view.sampled) })}
					</p>
				</>
			);
		}
	}
	return (
		<TileFrame
			title={m.home_w_rising()}
			def={m.home_rising_def()}
			href="/rankings?sort=growth&period=week"
			contentRef={ref}
		>
			{content}
		</TileFrame>
	);
}
