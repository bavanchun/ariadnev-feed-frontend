import { AppLink } from "#/app/app-link";
import { Page, PageHeader } from "#/app/shell/page-header";
import { Button } from "#/components/ui/actions";
import { UnavailableState } from "#/components/ui/states/unavailable-state";
import { m } from "#/i18n/paraglide/messages.js";
import { FeedFilters } from "./feed-filters";
import { FeedHeader } from "./feed-screen";
import "./feed.css";

/** The feed list while its API is not there: the page header, disabled filters and the reason. */
export function FeedUnavailable() {
	return (
		<Page width="narrow" className="core-page core-feed">
			<FeedHeader />
			<FeedFilters
				scope="all"
				filters={{ topics: [], sources: [], language: "" }}
				options={{}}
				reason={m.core_feed_filters_reason()}
			/>
			<UnavailableState feature="feed" />
		</Page>
	);
}

/** One story's screen while the API is not there: a way back and the reason. */
export function FeedItemUnavailable() {
	return (
		<Page width="narrow" className="core-page core-feed-item">
			<div className="page-breadcrumbs">
				<Button
					variant="ghost"
					size="sm"
					iconStart="arrow-left"
					render={<AppLink href="/feed" />}
				>
					{m.core_feed_back()}
				</Button>
			</div>
			<PageHeader title={m.core_feed_title()} />
			<UnavailableState feature="feed" />
		</Page>
	);
}
