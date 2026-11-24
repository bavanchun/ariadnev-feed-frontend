import type { ReactNode } from "react";
import { FeatureScreen } from "#/app/feature-screen";
import { Icon } from "#/components/icon/icon";
import { RankingPreview } from "#/features/landing/landing-previews";
import {
	type DigestPreviewView,
	isDigestPreviewView,
} from "#/features/landing/model";
import { m } from "#/i18n/paraglide/messages.js";
import { date } from "#/lib/format";
import "./auth.css";

/** What the latest digest says this morning, in one line under the board. */
export function DigestLine({ view }: { view: DigestPreviewView }) {
	return (
		<p className="au-aside__digest">
			<Icon name="book-open" size={16} />
			<span>
				{m.auth_aside_digest({
					date: date(view.date, "day"),
					headline: view.headline,
				})}
			</span>
		</p>
	);
}

/** The column beside the sign-in card on wide screens: this morning's board and digest. */
export function SignInAside({
	board = <RankingPreview compact />,
	digest = (
		<FeatureScreen
			feature="digests"
			unavailable={null}
			render={(view) =>
				isDigestPreviewView(view) ? <DigestLine view={view} /> : null
			}
		/>
	),
}: {
	board?: ReactNode;
	digest?: ReactNode;
}) {
	return (
		<aside className="au-aside" aria-label={m.auth_aside_label()}>
			{board}
			{digest}
		</aside>
	);
}
