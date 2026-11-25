import { Fragment, type ReactNode } from "react";
import { AppLink } from "#/app/app-link";
import { Icon } from "#/components/icon/icon";
import { Button } from "#/components/ui/actions";
import { useCopy } from "#/components/ui/feedback/copy";
import { useToast } from "#/components/ui/feedback/toast";
import { m } from "#/i18n/paraglide/messages.js";
import { date } from "#/lib/format";
import { downloadFile } from "./download-file";
import type { ConsentTerms, DeletionReceipt, TermsItem } from "./model";
import { plural } from "./plural";

/** Keeps a terms version such as `2026-09` on one line: it never breaks at its hyphen. */
export function withVersion(text: string): ReactNode {
	const seen = new Map<string, number>();
	return text.split(/(\b\d{4}-\d{2}\b)/).map((part, index) => {
		const count = (seen.get(part) ?? 0) + 1;
		seen.set(part, count);
		const key = `${part}:${count}`;
		return index % 2 ? (
			<span key={key} className="acc-version">
				{part}
			</span>
		) : (
			<Fragment key={key}>{part}</Fragment>
		);
	});
}

export const openedText = (count: number) =>
	plural(count, m.account_priv_n_opened_one, m.account_priv_n_opened_other);

function TermsList({ items }: { items: TermsItem[] }) {
	return (
		<ul className="acc-bullets">
			{items.map((item) => (
				<li key={item.id}>
					{item.label}
					{item.detail ? (
						<span className="acc-bullets__detail">{item.detail}</span>
					) : null}
				</li>
			))}
		</ul>
	);
}

/** The three groups of the terms: what consent is for, what is recorded, what it never touches. */
export function TermsBlock({ terms }: { terms: ConsentTerms }) {
	const group = (title: string, items: TermsItem[]) => (
		<div className="acc-terms__group">
			<h3 className="t-label acc-terms__h">{title}</h3>
			<TermsList items={items} />
		</div>
	);
	return (
		<div className="acc-terms">
			{group(m.account_priv_purposes(), terms.purposes)}
			{group(m.account_priv_collected(), terms.dataCollected)}
			{group(m.account_priv_not_affected(), terms.notAffected)}
		</div>
	);
}

/** What consent changes, with the state in force marked. */
export function ModesBlock({
	terms,
	granted,
}: {
	terms: ConsentTerms;
	granted: boolean;
}) {
	const row = (text: string, on: boolean) => (
		<li
			className={`acc-modes__item${on ? " is-current" : ""}`}
			aria-current={on ? "true" : undefined}
		>
			<span className="acc-modes__mark" aria-hidden="true">
				<Icon name={on ? "check" : "dot"} size={14} />
			</span>
			<span className="acc-modes__text">
				<span>{text}</span>
				{on ? (
					<span className="acc-modes__now">{m.account_priv_mode_now()}</span>
				) : null}
			</span>
		</li>
	);
	return (
		<ul className="acc-modes" aria-label={m.account_priv_modes_label()}>
			{row(terms.withoutConsent, !granted)}
			{row(terms.withConsent, granted)}
		</ul>
	);
}

/** The member's own choices: always stored and applied, never used to learn behaviour. */
export function ChoicesBlock({
	terms,
	summaries,
	prefix,
	links,
}: {
	terms: ConsentTerms;
	summaries: Record<string, string>;
	prefix: string;
	/** Links to where each choice is edited; left out in a dialog, where they would leave the page. */
	links?: boolean;
}) {
	if (!terms.choicesKept.length) return null;
	const linkFor: Record<string, [string, () => string] | undefined> = {
		"topic-preferences": ["/account/preferences", m.account_priv_edit_choices],
		"saved-repos": ["/saved", m.account_priv_view_saved],
	};
	return (
		<section className="acc-choices" aria-labelledby={`${prefix}-choices-h`}>
			<h3 className="t-label acc-terms__h" id={`${prefix}-choices-h`}>
				{m.account_priv_choices_title()}
			</h3>
			<ul className="acc-bullets">
				{terms.choicesKept.map((item) => {
					const now = summaries[item.id];
					const link = links ? linkFor[item.id] : undefined;
					return (
						<li key={item.id}>
							{item.label}
							{now || link ? (
								<span className="acc-bullets__detail">
									{now}
									{now && link ? " · " : null}
									{link ? <AppLink href={link[0]}>{link[1]()}</AppLink> : null}
								</span>
							) : null}
						</li>
					);
				})}
			</ul>
			{terms.choicesNote ? (
				<p className="t-sm t-secondary acc-measure">{terms.choicesNote}</p>
			) : null}
		</section>
	);
}

const receiptJson = (receipt: DeletionReceipt, handle: string) =>
	JSON.stringify(
		{
			type: "behavioural-data-deletion",
			receipt: receipt.id,
			completedAt: receipt.at,
			termsVersion: receipt.version,
			account: `@${handle}`,
			purposesWithdrawn: receipt.purposes,
			deleted: { openedItems: receipt.opened },
			kept: receipt.kept,
		},
		null,
		2,
	);

/**
 * The record of a withdrawal: when it finished, the terms it was under, the purposes stopped, the
 * data deleted and the choices that stayed, with buttons to copy or download it as JSON.
 */
export function ReceiptBlock({
	receipt,
	handle,
	dataLabel,
	headingId,
	inDialog,
}: {
	receipt: DeletionReceipt;
	handle: string;
	/** What was recorded, in words, from the terms. */
	dataLabel: string;
	headingId: string;
	inDialog?: boolean;
}) {
	const copy = useCopy();
	const toast = useToast();
	const list = (items: string[]) => (
		<ul className="acc-cell-list">
			{items.map((item) => (
				<li key={item}>{item}</li>
			))}
		</ul>
	);
	return (
		<section
			className="acc-receipt"
			aria-labelledby={inDialog ? undefined : headingId}
		>
			{inDialog ? null : (
				<div className="acc-spread">
					<h3 className="t-h4" id={headingId}>
						{m.account_priv_receipt()}
					</h3>
					<code>{receipt.id}</code>
				</div>
			)}
			<dl className="acc-kv">
				{inDialog ? (
					<div>
						<dt>{m.account_priv_receipt_id()}</dt>
						<dd>
							<code>{receipt.id}</code>
						</dd>
					</div>
				) : null}
				<div>
					<dt>{m.account_priv_r_completed()}</dt>
					<dd>{date(receipt.at, "datetime")}</dd>
				</div>
				<div>
					<dt>{m.account_priv_terms()}</dt>
					<dd className="t-num acc-version">{receipt.version}</dd>
				</div>
				<div>
					<dt>{m.account_priv_r_purposes()}</dt>
					<dd>{list(receipt.purposes)}</dd>
				</div>
				<div>
					<dt>{m.account_priv_r_deleted()}</dt>
					<dd>
						<span className="acc-receipt__data">{dataLabel}</span>
						<span>{openedText(receipt.opened)}</span>
					</dd>
				</div>
				<div>
					<dt>{m.account_priv_r_kept()}</dt>
					<dd>{list(receipt.kept)}</dd>
				</div>
			</dl>
			<div className="acc-cluster">
				<Button
					size="sm"
					iconStart="copy"
					onClick={() => copy(receiptJson(receipt, handle))}
				>
					{m.account_priv_copy_receipt()}
				</Button>
				<Button
					size="sm"
					iconStart="download"
					onClick={() => {
						downloadFile(`${receipt.id}.json`, receiptJson(receipt, handle));
						toast(m.account_priv_downloaded(), { tone: "pos" });
					}}
				>
					{m.account_priv_download_receipt()}
				</Button>
			</div>
		</section>
	);
}
