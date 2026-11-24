import { Page, PageHeader } from "#/app/shell/page-header";
import {
	LiveIndicator,
	type LiveStream,
} from "#/components/ui/display/live-indicator";
import { m } from "#/i18n/paraglide/messages.js";
import { KeyHint } from "../core-screens/key-hint";
import { FeedEmpty } from "./feed-empty";
import { FeedFilters, type FeedFiltersProps } from "./feed-filters";
import { FeedList, type FeedListProps } from "./feed-list";
import "./feed.css";

/** The page header every state of the feed shares. */
export function FeedHeader({ live }: { live?: LiveStream }) {
	return (
		<PageHeader
			title={m.core_feed_title()}
			description={m.core_feed_subtitle()}
			actions={<LiveIndicator stream={live} />}
		/>
	);
}

export type FeedScreenProps = Pick<
	FeedListProps,
	"items" | "hrefFor" | "hasMore" | "loading" | "onLoadMore" | "loaded"
> & {
	filters: FeedFiltersProps;
	live?: LiveStream;
	/** A load of more stories failed. */
	failed?: boolean;
	onClearFilters?: () => void;
};

/**
 * The populated feed: header, scope and filters, the key hints and the stories (or the empty
 * state when none match). Filters are drawn from `filters`; with a `reason` they are disabled.
 */
export function FeedScreen({
	items,
	filters,
	live,
	failed,
	onClearFilters,
	...list
}: FeedScreenProps) {
	return (
		<Page width="narrow" className="core-page core-feed">
			<FeedHeader live={live} />
			<FeedFilters {...filters} />
			<KeyHint
				hints={[
					{ keys: ["J", "K"], label: m.core_keys_move() },
					{ keys: ["enter"], label: m.core_keys_open() },
					{ keys: ["O"], label: m.core_feed_open_original() },
				]}
			/>
			{items.length === 0 ? (
				<FeedEmpty onClear={onClearFilters} />
			) : (
				<FeedList items={items} {...list} />
			)}
			{failed ? (
				<p role="alert" className="t-sm core-muted">
					{m.core_error_feed()}
				</p>
			) : null}
		</Page>
	);
}
