import { AppLink } from "#/app/app-link";
import { Page, PageHeader } from "#/app/shell/page-header";
import { Button } from "#/components/ui/actions";
import { Card } from "#/components/ui/display/card";
import { EmptyState } from "#/components/ui/states/empty-state";
import { UnavailableState } from "#/components/ui/states/unavailable-state";
import { m } from "#/i18n/paraglide/messages.js";
import "../core-screens/core.css";
import "./digest.css";

/** The digest screens while the API is not there: the page header and the reason. */
export function DigestUnavailable({ title }: { title: string }) {
	return (
		<Page width="narrow" className="core-page">
			<PageHeader title={title} />
			<UnavailableState feature="digests" />
		</Page>
	);
}

/** A day with no edition (a date that exists but has no digest), or none at all yet. */
export function DigestMissing({ day }: { day?: string }) {
	return (
		<div className="page core-page core-digest">
			<div className="core-digest__main">
				<Card className="core-state">
					<EmptyState
						icon="calendar"
						headingLevel="h2"
						title={day ? m.core_digest_missing_title() : m.core_digest_none()}
						text={day ? m.core_digest_missing_text({ date: day }) : undefined}
						actions={
							day ? (
								<Button
									variant="primary"
									iconStart="book-open"
									render={<AppLink href="/digest" />}
								>
									{m.core_digest_latest()}
								</Button>
							) : undefined
						}
					/>
				</Card>
			</div>
		</div>
	);
}
