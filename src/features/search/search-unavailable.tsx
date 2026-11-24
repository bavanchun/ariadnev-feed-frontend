import { useId, useState } from "react";
import { Page, PageHeader } from "#/app/shell/page-header";
import { UnavailableState } from "#/components/ui/states/unavailable-state";
import { m } from "#/i18n/paraglide/messages.js";
import { SearchBox } from "./search-screen";
import "./search.css";

/**
 * Search while its API is not there: the field stays usable and keeps what was typed in the
 * address, so the screen is ready for the day results exist.
 */
export function SearchUnavailable({
	query,
	onQueryChange,
}: {
	query: string;
	onQueryChange: (query: string) => void;
}) {
	const listId = useId();
	// What is typed shows at once; the address follows it.
	const [text, setText] = useState(query);
	return (
		<Page width="narrow" className="core-page core-search">
			<PageHeader
				title={m.common_route_search()}
				description={m.core_search_lead()}
			/>
			<SearchBox
				query={text}
				onQueryChange={(next) => {
					setText(next);
					onQueryChange(next);
				}}
				listId={listId}
			/>
			<UnavailableState feature="search" />
		</Page>
	);
}
