import { useState } from "react";
import { m } from "#/i18n/paraglide/messages.js";
import { AccountPage } from "./account-page";
import type { PrivacyView } from "./model";
import {
	type ConsentHandlers,
	ConsentPanel,
	type Withdrawal,
} from "./privacy-consent";
import {
	DeletePanel,
	type ExportFile,
	ExportPanel,
	HistoryPanel,
} from "./privacy-panels";

/** The write handlers of the privacy screen; an absent handler leaves its control disabled. */
export type PrivacyHandlers = ConsentHandlers & {
	onExport?: () => Promise<ExportFile>;
	onDeleteAccount?: () => void | Promise<void>;
};

/**
 * The privacy screen: the personalisation consent and its terms, the history of every grant and
 * withdrawal with its record, the data export and the deletion of the account. Behavioural data
 * is recorded only after the member agrees; the screen says so in the terms it shows. Writing is
 * the caller's; without a handler the control stays, disabled.
 */
export function PrivacyPage({
	view,
	unread,
	onExport,
	onDeleteAccount,
	...consent
}: { view: PrivacyView; unread?: number } & PrivacyHandlers) {
	const [withdrawal, setWithdrawal] = useState<Withdrawal>({ phase: "idle" });
	return (
		<AccountPage
			current="account-privacy"
			unread={unread}
			title={m.common_route_account_privacy()}
			lead={m.account_priv_lead()}
		>
			<div className="acc-stack acc-panels">
				<ConsentPanel
					view={view}
					withdrawal={withdrawal}
					onWithdrawal={setWithdrawal}
					{...consent}
				/>
				<HistoryPanel view={view} />
				<ExportPanel onExport={onExport} />
				<DeletePanel view={view} onDelete={onDeleteAccount} />
			</div>
		</AccountPage>
	);
}
