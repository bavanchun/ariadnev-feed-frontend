import { AppLink } from "#/app/app-link";
import type { TileSize } from "#/components/bento/bento-types";
import { Button } from "#/components/ui/actions";
import { m } from "#/i18n/paraglide/messages.js";
import { date, number } from "#/lib/format";
import type { DigestView } from "../model";
import { TileFrame } from "../tile-frame";
import { Gain } from "./figures";
import { useContentBox } from "./use-content-box";

export function DigestBody({
	view,
	size,
}: {
	view: DigestView;
	size: TileSize;
}) {
	const [ref, box] = useContentBox(size);
	const narrow = (box?.bodyW ?? Number.POSITIVE_INFINITY) < 260;
	return (
		<TileFrame
			title={m.home_w_digest()}
			aside={
				<span className="tile-meta digest-tile__date">
					{date(view.date, "day")}
				</span>
			}
			className="tile--digest"
			contentRef={ref}
		>
			{box ? (
				<>
					{/* The headline always wraps in full; the bento row grows to fit it. */}
					<p className="digest-tile__headline">{view.headline}</p>
					{!narrow && box.h >= 170 ? (
						<p className="tile-meta">
							{m.home_digest_counts({
								stories: number(view.counts.stories),
								repos: number(view.counts.repos),
								releases: number(view.counts.releases),
							})}
						</p>
					) : null}
					{box.h >= 300 ? (
						<>
							{/* The edition's repositories in its own order: stars gained in 7 days. */}
							<ul className="digest-tile__repos">
								{view.repos.slice(0, 3).map((row) => (
									<li key={`${row.repo.owner}/${row.repo.name}`}>
										<span className="t-repo t-truncate">
											{row.repo.owner}/{row.repo.name}
										</span>
										<Gain value={row.gain} />
									</li>
								))}
							</ul>
							<p className="tile-meta">
								{m.home_digest_snap_short({
									snap: date(view.snapshotAt, "time"),
								})}
							</p>
						</>
					) : null}
					<Button
						variant="primary"
						iconEnd="arrow-right"
						className="digest-tile__cta"
						aria-label={narrow ? m.home_digest_cta() : undefined}
						render={<AppLink href="/digest" />}
					>
						{narrow ? m.home_digest_cta_short() : m.home_digest_cta()}
					</Button>
				</>
			) : null}
		</TileFrame>
	);
}
