import { Button } from "#/components/ui/actions";
import { Card } from "#/components/ui/display/card";
import { EmptyState } from "#/components/ui/states/empty-state";
import { m } from "#/i18n/paraglide/messages.js";
import "../core-screens/core.css";

/** The feed has no story to show: nothing matches the filters, or the source has none yet. */
export function FeedEmpty({ onClear }: { onClear?: () => void }) {
	return (
		<Card className="core-state">
			<EmptyState
				icon="filter"
				headingLevel="h2"
				title={m.core_feed_none_title()}
				text={m.core_feed_empty()}
				actions={
					onClear ? (
						<Button variant="primary" iconStart="x" onClick={onClear}>
							{m.core_feed_clear()}
						</Button>
					) : undefined
				}
			/>
		</Card>
	);
}
