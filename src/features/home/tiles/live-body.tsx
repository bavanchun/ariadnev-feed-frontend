import type { TileSize } from "#/components/bento/bento-types";
import { Icon } from "#/components/icon/icon";
import { LiveIndicator } from "#/components/ui/display/live-indicator";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { date } from "#/lib/format";
import type { LiveView, RepoRef } from "../model";
import { TileFrame } from "../tile-frame";
import { changeClass, Gain } from "./figures";
import { useLiveStream } from "./live-stream";
import { useContentBox } from "./use-content-box";

const nameOf = (repo: RepoRef) => `${repo.owner}/${repo.name}`;

/** One rank move: an arrow and "#15 → #14", with the same move spelled out for a screen reader. */
function MoveCell({ from, to }: { from: number; to: number }) {
	const moved = from - to;
	return (
		<span className={cn("live-log__move", changeClass(moved))}>
			<Icon
				name={moved > 0 ? "arrow-up" : moved < 0 ? "arrow-down" : "minus"}
				size={12}
			/>
			{moved === 0 ? (
				<span className="t-num">#{to}</span>
			) : (
				<>
					<span className="t-num live-log__from">#{from}</span>
					<span className="live-log__arrow"> → </span>
					<span className="t-num">#{to}</span>
				</>
			)}
			<span className="sr-only">
				{moved > 0
					? m.home_live_sr_up({ n: moved })
					: moved < 0
						? m.home_live_sr_down({ n: -moved })
						: m.home_live_sr_same()}
			</span>
		</span>
	);
}

export function LiveBody({ view, size }: { view: LiveView; size: TileSize }) {
	const [ref, box] = useContentBox(size);
	const stream = useLiveStream();
	let content = null;
	if (box) {
		// Live changes from this session come first; the remaining rows show today's rank moves
		// against yesterday, so a quiet stream still leaves an honest, useful tile.
		let budget = Math.max(2, Math.floor((box.h + 1) / 36));
		const log = view.session;
		const movers = view.movers;
		let sessionRows = null;
		if (log.length) {
			const shown = Math.min(
				log.length,
				Math.max(1, budget - 1 - (movers.length && budget >= 6 ? 3 : 0)),
			);
			sessionRows = (
				<>
					<h3 className="tile-sub live-sub">{m.home_live_session()}</h3>
					<ol className="live-log">
						{log.slice(0, shown).map((event) => (
							<li key={event.at} className="live-log__row">
								<span className="t-num t-muted live-log__time">
									{date(event.at, "time")}
								</span>
								<span className="t-repo live-log__name t-truncate">
									{nameOf(event.repo)}
								</span>
								<MoveCell from={event.from} to={event.to} />
								{box.w >= 300 ? (
									<Gain value={event.gained} className="live-log__gain" />
								) : null}
							</li>
						))}
					</ol>
				</>
			);
			budget -= 1 + shown;
		} else {
			sessionRows = (
				<p className="live-wait">
					<Icon name="radio" size={14} />
					<span>
						{m.home_live_waiting_short({ time: date(view.since, "time") })}
					</span>
				</p>
			);
			budget -= 1;
		}
		content = (
			<>
				{sessionRows}
				{budget >= 2 && movers.length ? (
					<>
						<h3 className="tile-sub live-sub">{m.home_live_vs_yesterday()}</h3>
						<ol className="live-log live-log--movers">
							{movers.slice(0, budget - 1).map((row) => (
								<li key={nameOf(row.repo)} className="live-log__row">
									<span className="t-repo live-log__name t-truncate">
										{nameOf(row.repo)}
									</span>
									<MoveCell from={row.from} to={row.to} />
								</li>
							))}
						</ol>
					</>
				) : null}
			</>
		);
	}
	return (
		<TileFrame
			title={m.home_w_live()}
			aside={<LiveIndicator stream={stream} />}
			contentRef={ref}
		>
			{content}
		</TileFrame>
	);
}
