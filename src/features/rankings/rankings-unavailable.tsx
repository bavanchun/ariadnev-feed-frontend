import { Page, PageHeader } from "#/app/shell/page-header";
import { Segmented, Select } from "#/components/ui/inputs";
import { UnavailableState } from "#/components/ui/states/unavailable-state";
import { m } from "#/i18n/paraglide/messages.js";
import "../core-screens/core.css";
import { periods } from "./model";
import "./rankings.css";

const label = {
	day: m.core_rank_period_day,
	week: m.core_rank_period_week,
	month: m.core_rank_period_month,
};

/** The rankings while their API is not there: the header, the controls switched off and the reason. */
export function RankingsUnavailable() {
	return (
		<Page width="wide" className="core-rank">
			<PageHeader title={m.core_rank_title()} />
			<div className="core-toolbar core-rank__toolbar">
				<Segmented
					aria-label={m.core_rank_period()}
					defaultValue="day"
					options={periods.map((value) => ({
						value,
						label: label[value](),
						disabled: true,
					}))}
				/>
				<div className="core-toolbar__field core-toolbar__lang">
					<Select
						aria-label={m.core_rank_filter_lang()}
						value=""
						disabled
						options={[{ value: "", label: m.core_rank_all_langs() }]}
					/>
				</div>
				<p className="t-sm core-muted core-toolbar__reason">
					{m.core_toolbar_reason()}
				</p>
			</div>
			<UnavailableState feature="rankings" />
		</Page>
	);
}
