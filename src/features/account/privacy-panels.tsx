import { useState } from "react";
import { Button } from "#/components/ui/actions";
import { Badge } from "#/components/ui/display/badge";
import { Progress } from "#/components/ui/display/progress";
import { Banner } from "#/components/ui/feedback/banner";
import { useToast } from "#/components/ui/feedback/toast";
import { Field } from "#/components/ui/inputs/field";
import { Input } from "#/components/ui/inputs/input";
import { Dialog } from "#/components/ui/overlays/dialog";
import { m } from "#/i18n/paraglide/messages.js";
import { date, number } from "#/lib/format";
import { AccPanel } from "./acc-panel";
import { downloadFile } from "./download-file";
import type { ConsentEvent, PrivacyView } from "./model";
import { plural } from "./plural";
import {
	ChoicesBlock,
	ModesBlock,
	openedText,
	ReceiptBlock,
	TermsBlock,
	withVersion,
} from "./privacy-terms";

/** A finished data export, ready to download. */
export type ExportFile = { name: string; text: string; at: string };

function EventBadge({ event }: { event: ConsentEvent }) {
	return event.action === "granted" ? (
		<Badge icon="check">{m.account_priv_h_granted()}</Badge>
	) : (
		<Badge icon="minus">{m.account_priv_h_withdrawn()}</Badge>
	);
}

function EventPurposes({ event }: { event: ConsentEvent }) {
	return event.purposes ? (
		<ul className="acc-cell-list">
			{event.purposes.map((purpose) => (
				<li key={purpose}>{purpose}</li>
			))}
		</ul>
	) : (
		<span className="t-muted">
			<span aria-hidden="true">–</span>
			<span className="sr-only">{m.account_priv_no_record()}</span>
		</span>
	);
}

/**
 * Every consent event with the record it left: a grant the terms version agreed to, a withdrawal
 * its deletion receipt. A table where there is room, a card for each event where there is not.
 */
export function HistoryPanel({ view }: { view: PrivacyView }) {
	const [receipt, setReceipt] = useState<ConsentEvent | null>(null);
	const [terms, setTerms] = useState<ConsentEvent | null>(null);
	const events = [...view.history].reverse();
	const kind = (event: ConsentEvent) =>
		event.receipt
			? "receipt"
			: event.action === "granted" && event.purposes
				? "terms"
				: null;
	const record = (event: ConsentEvent, card: boolean) => {
		const which = kind(event);
		if (which === "receipt" && event.receipt) {
			return card ? (
				<Button size="sm" onClick={() => setReceipt(event)}>
					{`${m.account_priv_receipt()} ${event.receipt.id}`}
				</Button>
			) : (
				<button
					type="button"
					className="acc-rec t-num"
					onClick={() => setReceipt(event)}
				>
					{event.receipt.id}
				</button>
			);
		}
		if (which === "terms") {
			return card ? (
				<Button size="sm" onClick={() => setTerms(event)}>
					{m.account_priv_terms_of({ version: event.version })}
				</Button>
			) : (
				<button
					type="button"
					className="acc-rec"
					onClick={() => setTerms(event)}
				>
					{m.account_priv_terms_of({ version: event.version })}
				</button>
			);
		}
		return card ? (
			<span className="t-sm t-muted">{m.account_priv_no_record()}</span>
		) : (
			<span className="t-muted">
				<span aria-hidden="true">–</span>
				<span className="sr-only">{m.account_priv_no_record()}</span>
			</span>
		);
	};
	const noTerms = events.some(
		(event) => event.action === "granted" && !event.purposes,
	);
	const noReceipt = events.some(
		(event) => event.action === "withdrawn" && !event.receipt,
	);
	const archived = events.find(
		(event) => event.purposes && event.version !== view.terms.version,
	);
	const notes = [
		archived
			? m.account_priv_archived_note({
					version: archived.version,
					next: view.terms.version,
				})
			: null,
		noTerms ? m.account_priv_no_terms_note() : null,
		noReceipt ? m.account_priv_no_receipt_note() : null,
	].filter(Boolean);
	const dataLabel = view.terms.dataCollected
		.map((item) => item.label)
		.join("; ");
	return (
		<AccPanel
			id="history"
			title={m.account_priv_history_title()}
			desc={m.account_priv_history_desc()}
		>
			<div className="acc-stack acc-history-host acc-gap-3">
				<div className="table-wrap">
					<table className="table table--compact acc-history">
						<caption className="sr-only">
							{m.account_priv_history_title()}
						</caption>
						<thead>
							<tr>
								<th scope="col">{m.account_priv_h_action()}</th>
								<th scope="col">{m.account_priv_terms()}</th>
								<th scope="col">{m.account_priv_purposes()}</th>
								<th scope="col">{m.account_priv_h_when()}</th>
								<th scope="col">{m.account_priv_h_record()}</th>
							</tr>
						</thead>
						<tbody>
							{events.map((event) => (
								<tr key={`${event.action}-${event.at}`}>
									<td>
										<EventBadge event={event} />
									</td>
									<td className="t-num acc-version">{event.version}</td>
									<td>
										<EventPurposes event={event} />
									</td>
									<td>{date(event.at, "medium")}</td>
									<td>{record(event, false)}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
				<ul className="acc-hcards" aria-label={m.account_priv_history_title()}>
					{events.map((event) => (
						<li key={`${event.action}-${event.at}`} className="acc-hcard">
							<div className="acc-hcard__head">
								<EventBadge event={event} />
								<span className="acc-hcard__meta">
									<span className="acc-hcard__version">
										{withVersion(
											m.account_priv_h_version({ version: event.version }),
										)}
									</span>
									<span aria-hidden="true"> · </span>
									<time dateTime={event.at}>{date(event.at, "medium")}</time>
								</span>
							</div>
							<div className="acc-hcard__purposes">
								<span className="t-caption acc-hcard__label">
									{m.account_priv_purposes()}
								</span>
								<EventPurposes event={event} />
							</div>
							<div className="acc-hcard__action">{record(event, true)}</div>
						</li>
					))}
				</ul>
				{notes.length ? (
					<p className="t-caption acc-history-note acc-measure">
						{withVersion(notes.join(" "))}
					</p>
				) : null}
			</div>
			<Dialog
				open={receipt !== null}
				onOpenChange={(open) => !open && setReceipt(null)}
				className="acc-dlg"
				title={m.account_priv_receipt_title()}
				actions={
					<Button onClick={() => setReceipt(null)}>
						{m.ui_overlays_close()}
					</Button>
				}
			>
				{receipt?.receipt ? (
					<ReceiptBlock
						receipt={receipt.receipt}
						handle={view.handle}
						dataLabel={dataLabel}
						headingId="acc-receipt-dlg"
						inDialog
					/>
				) : null}
			</Dialog>
			<Dialog
				open={terms !== null}
				onOpenChange={(open) => !open && setTerms(null)}
				className="acc-dlg"
				title={m.account_priv_terms_title({ version: terms?.version ?? "" })}
				actions={
					<Button onClick={() => setTerms(null)}>
						{m.ui_overlays_close()}
					</Button>
				}
			>
				{terms ? (
					<div className="acc-stack acc-gap-4">
						{terms.version === view.terms.version ? (
							<>
								<p>
									{withVersion(
										m.account_priv_terms_intro({ version: terms.version }),
									)}
								</p>
								<ModesBlock terms={view.terms} granted={view.consent.granted} />
								<TermsBlock terms={view.terms} />
								<ChoicesBlock
									terms={view.terms}
									summaries={view.choiceSummaries}
									prefix="acc-terms-dlg"
								/>
							</>
						) : (
							<>
								<p>
									{withVersion(
										m.account_priv_archived_intro({
											version: terms.version,
											next: view.terms.version,
										}),
									)}
								</p>
								<div className="acc-terms__group">
									<h3 className="t-label acc-terms__h">
										{m.account_priv_purposes()}
									</h3>
									<ul className="acc-bullets">
										{(terms.purposes ?? []).map((purpose) => (
											<li key={purpose}>{purpose}</li>
										))}
									</ul>
								</div>
							</>
						)}
					</div>
				) : null}
			</Dialog>
		</AccPanel>
	);
}

/** The data export: what the file holds, what it never holds, and the file once it is ready. */
export function ExportPanel({
	onExport,
}: {
	/** Builds the file on the server; resolves when it is ready. */
	onExport?: () => Promise<ExportFile>;
}) {
	const toast = useToast();
	const [state, setState] = useState<
		| { phase: "idle" }
		| { phase: "running" }
		| { phase: "ready"; file: ExportFile }
	>({ phase: "idle" });
	const start = async () => {
		if (!onExport) return;
		setState({ phase: "running" });
		setState({ phase: "ready", file: await onExport() });
	};
	const includes = [
		m.account_exp_inc_profile,
		m.account_exp_inc_saved,
		m.account_exp_inc_collections,
		m.account_exp_inc_prefs,
		m.account_exp_inc_consent,
		m.account_exp_inc_keys,
		m.account_exp_inc_ai,
	];
	return (
		<AccPanel
			id="export"
			title={m.account_exp_title()}
			desc={m.account_exp_desc()}
			actions={
				state.phase === "running" ? undefined : state.phase === "ready" ? (
					<Button
						variant="ghost"
						iconStart="refresh"
						disabled={!onExport}
						onClick={start}
					>
						{m.account_exp_again()}
					</Button>
				) : (
					<Button iconStart="download" disabled={!onExport} onClick={start}>
						{m.account_exp_prepare()}
					</Button>
				)
			}
		>
			<div className="acc-stack acc-gap-3">
				<ul className="acc-bullets acc-cols">
					{includes.map((text) => (
						<li key={text.name}>{text()}</li>
					))}
				</ul>
				<p className="t-caption">{m.account_exp_never()}</p>
				{state.phase === "running" ? (
					<div className="acc-stack acc-gap-2" role="status">
						<span className="t-sm">{m.account_exp_preparing()}</span>
						<Progress value={null} label={m.account_exp_preparing()} />
					</div>
				) : null}
				{state.phase === "ready" ? (
					<Banner
						tone="pos"
						title={m.account_exp_ready()}
						text={m.account_exp_ready_text({
							size: `${number(Math.max(1, Math.round(state.file.text.length / 1024)))} KB`,
							when: date(state.file.at, "datetime"),
						})}
						actions={
							<Button
								size="sm"
								variant="primary"
								iconStart="download"
								onClick={() => {
									downloadFile(state.file.name, state.file.text);
									toast(m.account_exp_downloaded(), { tone: "pos" });
								}}
							>
								{m.account_exp_download()}
							</Button>
						}
					/>
				) : null}
			</div>
		</AccPanel>
	);
}

function DeletionList({
	view,
	extra,
}: {
	view: PrivacyView;
	extra?: string[];
}) {
	const { holdings, consent, history, handle } = {
		...view,
		handle: view.handle,
	};
	const historyText = plural(
		history.length,
		m.account_del_history_n_one,
		m.account_del_history_n_other,
	);
	const facts = [
		plural(holdings.saved, m.account_del_saved_one, m.account_del_saved_other),
		plural(
			holdings.collections,
			m.account_del_collections_one,
			m.account_del_collections_other,
		),
		plural(
			holdings.activeKeys,
			m.account_del_keys_one,
			m.account_del_keys_other,
		),
		plural(holdings.aiKeys, m.account_del_ai_one, m.account_del_ai_other),
		consent.granted
			? m.account_del_consent_on({
					opened: openedText(view.openedRecorded),
					history: historyText,
				})
			: m.account_del_consent_off({ history: historyText }),
		m.account_del_methods({ handle }),
		...(extra ?? []),
	];
	return (
		<ul className="acc-bullets">
			{facts.map((fact) => (
				<li key={fact}>{fact}</li>
			))}
		</ul>
	);
}

/** Deleting the account: what goes with it, and a confirmation that asks for the handle to be typed. */
export function DeletePanel({
	view,
	onDelete,
}: {
	view: PrivacyView;
	onDelete?: () => void | Promise<void>;
}) {
	const [open, setOpen] = useState(false);
	const [typed, setTyped] = useState("");
	const [busy, setBusy] = useState(false);
	const matches = typed.trim() === view.handle;
	const close = (next: boolean) => {
		if (busy) return;
		setOpen(next);
		if (!next) setTyped("");
	};
	return (
		<AccPanel
			id="delete"
			danger
			title={m.account_del_title()}
			desc={m.account_del_desc()}
			actions={
				<Button
					variant="danger"
					iconStart="trash"
					disabled={!onDelete}
					onClick={() => setOpen(true)}
				>
					{m.account_del_action()}
				</Button>
			}
		>
			<DeletionList view={view} extra={[m.account_del_final()]} />
			<Dialog
				open={open}
				onOpenChange={close}
				size="sm"
				className="acc-dlg"
				title={m.account_del_confirm_title()}
				actions={
					<>
						<Button disabled={busy} onClick={() => close(false)}>
							{m.ui_overlays_cancel()}
						</Button>
						<Button
							variant="danger"
							disabled={!matches || busy}
							onClick={async () => {
								setBusy(true);
								await onDelete?.();
								setBusy(false);
								setOpen(false);
							}}
						>
							{m.account_del_confirm_action()}
						</Button>
					</>
				}
			>
				<form
					className="acc-stack"
					noValidate
					onSubmit={(event) => event.preventDefault()}
				>
					<Banner tone="neg" text={m.account_del_confirm_text()} />
					<DeletionList view={view} />
					<Field label={m.account_typed_label()}>
						<p className="acc-phrase" id="acc-del-phrase">
							{view.handle}
						</p>
						<Input
							value={typed}
							disabled={busy}
							autoComplete="off"
							spellCheck={false}
							aria-describedby="acc-del-phrase"
							onChange={(event) => setTyped(event.target.value)}
						/>
					</Field>
				</form>
			</Dialog>
		</AccPanel>
	);
}
