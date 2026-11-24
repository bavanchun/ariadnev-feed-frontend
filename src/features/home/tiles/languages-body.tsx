import type { TileSize } from "#/components/bento/bento-types";
import { BarChart } from "#/components/charts/bar-chart";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { signed } from "#/lib/format";
import type { LanguagesView } from "../model";
import { TileFrame } from "../tile-frame";
import { share } from "./figures";
import { useContentBox } from "./use-content-box";

export function LanguagesBody({
	view,
	size,
}: {
	view: LanguagesView;
	size: TileSize;
}) {
	const [ref, box] = useContentBox(size);
	const list = view.rows;
	const total = list.reduce((sum, row) => sum + row.gain, 0) || 1;
	// Wide tiles show each language's share of the week's gain; narrow ones the gain itself,
	// signed and in the change colour like every other gain.
	const shares = (box?.w ?? 0) >= 420;
	const height = box?.h ?? 0;
	const count = Math.max(
		2,
		Math.min(list.length, Math.floor((height - (height >= 200 ? 28 : 0)) / 29)),
	);
	const leader = list[0];
	return (
		<TileFrame
			title={m.home_w_languages()}
			def={shares ? m.home_lang_def_share() : m.home_lang_def_gain()}
			href="/rankings?period=week"
			className={cn("tile--langs", !shares && "is-gains")}
			contentRef={ref}
		>
			{box && leader ? (
				<>
					<BarChart
						orientation="horizontal"
						data={list.slice(0, count).map((row) => ({
							label: row.language,
							value: shares
								? Math.round((row.gain / total) * 1000) / 10
								: row.gain,
						}))}
						title={
							shares
								? m.home_lang_chart_title_share()
								: m.home_lang_chart_title()
						}
						format={shares ? share : (value) => signed(value)}
					/>
					{height >= 200 ? (
						<p className="tile-meta">
							{m.home_lang_leader({
								lang: leader.language,
								share: share((leader.gain / total) * 100),
							})}
						</p>
					) : null}
				</>
			) : null}
		</TileFrame>
	);
}
