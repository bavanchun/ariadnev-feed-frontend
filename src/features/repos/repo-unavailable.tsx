import { Page } from "#/app/shell/page-header";
import { Breadcrumbs } from "#/components/ui/display/breadcrumbs";
import { UnavailableState } from "#/components/ui/states/unavailable-state";
import { m } from "#/i18n/paraglide/messages.js";
import "../core-screens/core.css";
import { RepoName } from "../core-screens/repo-name";
import "./repo.css";

/** A repository's screen while its API is not there: where it sits, its name and the reason. */
export function RepoUnavailable({
	owner,
	name,
}: {
	owner: string;
	name: string;
}) {
	return (
		<Page className="core-repo">
			<Breadcrumbs
				items={[
					{ label: m.common_nav_rankings(), href: "/rankings" },
					{ label: `${owner}/${name}` },
				]}
			/>
			<header className="core-repo__head">
				<div className="core-repo__titles">
					<h1 className="core-repo__title">
						<RepoName id={`${owner}/${name}`} />
					</h1>
				</div>
			</header>
			<UnavailableState feature="repository" />
		</Page>
	);
}
