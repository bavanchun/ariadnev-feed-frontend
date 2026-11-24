import { Icon } from "#/components/icon/icon";
import { m } from "#/i18n/paraglide/messages.js";
import { number } from "#/lib/format";
import { changeClass } from "./change-class";
import "./core.css";

/** The periods a rank is compared over, as the design names them in running text. */
export type RankPeriod = "day" | "week" | "month";

export const periodLabel: Record<RankPeriod, () => string> = {
	day: m.core_rank_period_day,
	week: m.core_rank_period_week,
	month: m.core_rank_period_month,
};

/**
 * How a repository's place moved since the previous period: an arrow and the number of places,
 * lime when it climbed and rose when it fell. A repository that was not ranked before is new.
 */
export function RankChange({
	rank,
	previous,
	period,
}: {
	rank: number;
	previous: number | null;
	period: RankPeriod;
}) {
	if (previous === null)
		return <span className="core-rchg is-new">{m.core_rank_new()}</span>;
	const moved = previous - rank;
	const phrase = periodLabel[period]().toLowerCase();
	const text =
		moved > 0
			? m.core_rank_up_by({ n: moved, period: phrase })
			: moved < 0
				? m.core_rank_down_by({ n: -moved, period: phrase })
				: m.core_rank_same();
	return (
		<span className={`core-rchg ${changeClass(moved)}`} title={text}>
			<span aria-hidden="true" className="core-rchg__vis">
				<Icon
					name={moved > 0 ? "arrow-up" : moved < 0 ? "arrow-down" : "minus"}
					size={12}
				/>
				{moved ? number(Math.abs(moved)) : null}
			</span>
			<span className="sr-only">{text}</span>
		</span>
	);
}
