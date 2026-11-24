import { Page, PageHeader } from "#/app/shell/page-header";
import { Button } from "#/components/ui/actions";
import { UnavailableState } from "#/components/ui/states/unavailable-state";
import { m } from "#/i18n/paraglide/messages.js";
import "../core-screens/core.css";
import "./compare.css";

/** Compare while its API is not there: the header, the disabled Add control and the reason. */
export function CompareUnavailable() {
	return (
		<Page width="wide" className="core-page core-compare">
			<PageHeader
				title={m.common_route_compare()}
				description={m.core_cmp_page_lead()}
			/>
			<div className="core-compare__body">
				<div className="core-cmp-picks">
					<div className="core-cmp-add">
						<Button
							iconStart="plus"
							iconEnd="chevron-down"
							disabled
							aria-describedby="core-cmp-reason"
						>
							{m.core_cmp_page_add()}
						</Button>
						<p
							className="t-sm core-muted core-cmp-maxnote"
							id="core-cmp-reason"
						>
							{m.core_toolbar_reason()}
						</p>
					</div>
				</div>
				<UnavailableState feature="compare" />
			</div>
		</Page>
	);
}
