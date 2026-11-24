import type { TileSize } from "#/components/bento/bento-types";
import { LiveIndicator } from "#/components/ui/display/live-indicator";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { number } from "#/lib/format";
import type { PulseView } from "../model";
import { TileFrame } from "../tile-frame";
import { bigCount, Gain } from "./figures";
import { useLiveStream } from "./live-stream";
import { useContentBox } from "./use-content-box";

/** A figure at the size the tile has room for; a gain takes the change colour. */
function Figure({
	value,
	size,
	gain,
}: {
	value: number;
	size: "tile-big" | "tile-mid";
	gain?: boolean;
}) {
	return gain ? (
		<Gain value={value} className={size} />
	) : (
		<span className={cn(size, "t-num")}>{number(value)}</span>
	);
}

export function PulseBody({ view, size }: { view: PulseView; size: TileSize }) {
	const [ref, box] = useContentBox(size);
	const stream = useLiveStream();
	const leader = view.leader;
	return (
		<TileFrame
			title={m.home_w_pulse()}
			aside={<LiveIndicator stream={stream} />}
			contentRef={ref}
		>
			{box ? (
				<>
					{box.w < 340 ? (
						<>
							<div className="pulse-hero">
								<Figure value={view.starsGained} size="tile-big" gain />
								<span className="tile-label">
									{m.home_pulse_stars_sample({ n: number(view.sampled) })}
								</span>
							</div>
							<p className="tile-meta">
								{m.home_pulse_line({
									items: number(view.newStories),
									repos: bigCount(view.tracked),
								})}
							</p>
						</>
					) : (
						<>
							<dl className="pulse-stats">
								<div>
									<dt>{m.home_pulse_stars_dt()}</dt>
									<dd>
										<Figure value={view.starsGained} size="tile-big" gain />
									</dd>
								</div>
								<div>
									<dt>{m.home_pulse_items_dt()}</dt>
									<dd>
										<Figure value={view.newStories} size="tile-mid" />
									</dd>
								</div>
								{box.w >= 420 ? (
									<div>
										<dt>{m.home_pulse_repos_dt()}</dt>
										<dd>
											<span className="tile-mid t-num">
												{bigCount(view.tracked)}
											</span>
										</dd>
									</div>
								) : null}
							</dl>
							<p className="tile-meta">
								{m.home_pulse_sample_note({ n: number(view.sampled) })}
							</p>
						</>
					)}
					{box.h >= 150 && leader ? (
						<p className="tile-meta">
							{m.home_pulse_leader_label({
								name: `${leader.repo.owner}/${leader.repo.name}`,
							})}{" "}
							<Gain value={leader.gain} />
						</p>
					) : null}
				</>
			) : null}
		</TileFrame>
	);
}
