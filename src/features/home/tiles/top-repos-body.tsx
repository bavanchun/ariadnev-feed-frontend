import { type CSSProperties, useState } from "react";
import { AppLink } from "#/app/app-link";
import type { TileSize } from "#/components/bento/bento-types";
import { Segmented } from "#/components/ui/inputs/segmented";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { number } from "#/lib/format";
import { type Period, periods, type TopReposView } from "../model";
import { TileFrame } from "../tile-frame";
import {
	changeClass,
	Gain,
	pct,
	periodLabel,
	RepoName,
	repoHref,
	Spark,
} from "./figures";
import { rowsThatFit, useContentBox } from "./use-content-box";

export function TopReposBody({
	view,
	size,
}: {
	view: TopReposView;
	size: TileSize;
}) {
	const [ref, box] = useContentBox(size);
	const [period, setPeriod] = useState<Period>("day");
	const wide = (box?.bodyW ?? 0) >= 460;
	const aside = wide ? (
		<Segmented
			size="sm"
			value={period}
			aria-label={m.home_rank_period()}
			options={periods.map((value) => ({
				value,
				label: periodLabel(value),
			}))}
			onValueChange={(value) => setPeriod(value as Period)}
		/>
	) : undefined;

	let rows = null;
	if (box) {
		const width = box.w;
		const count = rowsThatFit(box.h, 40, 2, 12);
		// Columns appear as the width allows and the 30-day line takes what is left, so no
		// column sits empty between the name and the numbers.
		const showGrowth = width >= 440;
		const showLang = width >= 620;
		const showSpark = width >= 380;
		const fixed =
			28 +
			200 +
			64 +
			(showGrowth ? 60 : 0) +
			(showLang ? 96 : 0) +
			12 * (3 + (showGrowth ? 1 : 0) + (showLang ? 1 : 0));
		const sparkWidth = showSpark
			? Math.max(56, Math.min(260, width - fixed))
			: 0;
		const columns = [
			"2.5ch",
			"minmax(0, 1fr)",
			...(showLang ? ["minmax(0, 12ch)"] : []),
			...(sparkWidth ? [`${sparkWidth}px`] : []),
			"minmax(6ch, auto)",
			...(showGrowth ? ["7ch"] : []),
		].join(" ");
		rows = (
			<ol
				className="tile-rows tile-rows--repos"
				style={{ "--row-cols": columns } as CSSProperties}
			>
				{view[period].slice(0, count).map((row) => (
					<li key={`${row.repo.owner}/${row.repo.name}`}>
						<AppLink
							className="tile-row"
							href={repoHref(row.repo)}
							data-focus-key={`tile-top:${row.repo.owner}/${row.repo.name}`}
						>
							<span className="tile-row__rank t-num">{number(row.rank)}</span>
							<RepoName repo={row.repo} className="tile-row__name" />
							{showLang ? (
								<span className="tile-row__lang t-truncate">
									{row.language}
								</span>
							) : null}
							{sparkWidth ? (
								<span className="tile-row__spark">
									<Spark values={row.spark} width={sparkWidth} height={22} />
								</span>
							) : null}
							<Gain value={row.gain} className="tile-row__num" />
							{showGrowth ? (
								<span
									className={cn(
										"tile-row__num t-num",
										row.growth !== null && changeClass(row.growth),
									)}
								>
									{row.growth === null ? "—" : pct(row.growth)}
								</span>
							) : null}
						</AppLink>
					</li>
				))}
			</ol>
		);
	}
	return (
		<TileFrame
			title={m.home_w_top_repos()}
			aside={aside}
			href={`/rankings?period=${period}`}
			contentRef={ref}
		>
			{rows}
		</TileFrame>
	);
}
