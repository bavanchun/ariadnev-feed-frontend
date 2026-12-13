import { useEffect, useState } from "react";
import { Icon } from "#/components/icon/icon";
import { Button } from "#/components/ui/actions";
import { Badge } from "#/components/ui/display/badge";
import { Banner } from "#/components/ui/feedback/banner";
import { useToast } from "#/components/ui/feedback/toast";
import { Checkbox } from "#/components/ui/inputs/checkbox";
import { Dialog } from "#/components/ui/overlays/dialog";
import { m } from "#/i18n/paraglide/messages.js";
import { date } from "#/lib/format";
import { AccPanel } from "./acc-panel";
import type { DeletionReceipt, PrivacyView } from "./model";
import {
	ChoicesBlock,
	ModesBlock,
	openedText,
	ReceiptBlock,
	TermsBlock,
	withVersion,
} from "./privacy-terms";

/** The write handlers of consent; an absent handler leaves its control disabled. */
export type ConsentHandlers = {
	onGrant?: () => void | Promise<void>;
	/** Withdraws and deletes what was recorded; resolves with the receipt once it is done. */
	onWithdraw?: () => Promise<DeletionReceipt>;
};

/** Where a withdrawal stands: nothing, running on the server, or finished with its receipt. */
export type Withdrawal =
	| { phase: "idle" }
	| { phase: "running" }
	| { phase: "done"; receipt: DeletionReceipt };

const steps = [
	{ id: "stop", text: () => m.account_priv_step_stop() },
	{
		id: "opened",
		text: (opened: number) =>
			m.account_priv_step_opened({ n: openedText(opened) }),
	},
	{ id: "reset", text: () => m.account_priv_step_reset() },
] as const;

function WithdrawalProgress({
	view,
	state,
}: {
	view: PrivacyView;
	state: Exclude<Withdrawal, { phase: "idle" }>;
}) {
	const done = state.phase === "done";
	return (
		<div className="acc-withdraw">
			<h3 className="t-h4" id="acc-wd-title" tabIndex={-1}>
				{done ? m.account_priv_done_title() : m.account_priv_running_title()}
			</h3>
			<ol className="acc-wsteps" aria-label={m.account_priv_progress_label()}>
				{steps.map((step) => {
					const status = done ? "done" : "now";
					return (
						<li key={step.id} className={`acc-wsteps__item is-${status}`}>
							<span className="acc-wsteps__mark" aria-hidden="true">
								{done ? (
									<Icon name="check" size={14} />
								) : (
									<span className="spinner" />
								)}
							</span>
							<div className="acc-wsteps__text">
								<span>{step.text(view.openedRecorded)}</span>
								<span className="sr-only">
									{" "}
									{done
										? m.account_priv_step_done()
										: m.account_priv_step_now()}
								</span>
							</div>
						</li>
					);
				})}
			</ol>
			{done ? (
				<ReceiptBlock
					receipt={state.receipt}
					handle={view.handle}
					dataLabel={view.terms.dataCollected
						.map((item) => item.label)
						.join("; ")}
					headingId="acc-receipt"
				/>
			) : (
				<p className="t-caption" role="status">
					{m.account_priv_running_note()}
				</p>
			)}
		</div>
	);
}

/**
 * Where to withdraw: the terms' own sentence about the Privacy page is replaced by a pointer to
 * the button at the top of this section, and the rest (what a withdrawal deletes and keeps) is
 * the terms' text.
 */
function WithdrawNote({ terms }: { terms: PrivacyView["terms"] }) {
	const match = /^(.+?[.!?])\s+([\s\S]+)$/.exec(terms.withdraw);
	const rest = match?.[2];
	const [before, after] = m
		.account_priv_withdraw_here({ action: "{action}" })
		.split("{action}");
	return (
		<p className="t-sm t-secondary acc-measure">
			{after === undefined ? (
				m.account_priv_withdraw_on_page({ action: m.account_priv_withdraw() })
			) : (
				<>
					{before}
					<button
						type="button"
						className="acc-inline-link"
						onClick={() => {
							const button = document.getElementById("acc-consent-action");
							button?.scrollIntoView({ block: "center" });
							button?.focus({ preventScroll: true });
						}}
					>
						{m.account_priv_withdraw()}
					</button>
					{after}
				</>
			)}
			{rest ? ` ${rest}` : null}
		</p>
	);
}

function GrantDialog({
	open,
	onOpenChange,
	view,
	onConfirm,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	view: PrivacyView;
	onConfirm: () => void;
}) {
	const [agreed, setAgreed] = useState(false);
	useEffect(() => {
		if (!open) setAgreed(false);
	}, [open]);
	const version = view.terms.version;
	return (
		<Dialog
			open={open}
			onOpenChange={onOpenChange}
			className="acc-dlg"
			title={m.account_priv_grant_title()}
			actions={
				<>
					<Button onClick={() => onOpenChange(false)}>
						{m.account_priv_not_now()}
					</Button>
					<Button variant="primary" disabled={!agreed} onClick={onConfirm}>
						{m.account_priv_grant_action()}
					</Button>
				</>
			}
		>
			<div className="acc-stack acc-gap-4">
				<p>{withVersion(m.account_priv_grant_intro({ version }))}</p>
				<ModesBlock terms={view.terms} granted={false} />
				<TermsBlock terms={view.terms} />
				<ChoicesBlock
					terms={view.terms}
					summaries={view.choiceSummaries}
					prefix="acc-grant"
				/>
				<p className="t-sm t-secondary acc-measure">
					{m.account_priv_withdraw_on_page({
						action: m.account_priv_withdraw(),
					})}
				</p>
				<Checkbox
					className="acc-check"
					label={m.account_priv_grant_ack({ version })}
					checked={agreed}
					onCheckedChange={setAgreed}
				/>
			</div>
		</Dialog>
	);
}

function WithdrawDialog({
	open,
	onOpenChange,
	view,
	onConfirm,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	view: PrivacyView;
	onConfirm: () => void;
}) {
	return (
		<Dialog
			open={open}
			onOpenChange={onOpenChange}
			size="sm"
			className="acc-dlg"
			title={m.account_priv_withdraw_title()}
			actions={
				<>
					<Button onClick={() => onOpenChange(false)}>
						{m.ui_overlays_cancel()}
					</Button>
					<Button variant="danger" onClick={onConfirm}>
						{m.account_priv_withdraw_action()}
					</Button>
				</>
			}
		>
			<div className="acc-stack acc-gap-3">
				<p>{m.account_priv_withdraw_intro()}</p>
				<ul className="acc-bullets">
					<li>{m.account_priv_w_stop()}</li>
					<li>
						{m.account_priv_w_delete({
							opened: openedText(view.openedRecorded),
						})}
					</li>
					<li>
						{m.account_priv_w_purposes()}
						<ul className="acc-bullets acc-bullets--nested">
							{view.terms.purposes.map((item) => (
								<li key={item.id}>{item.label}</li>
							))}
						</ul>
					</li>
					<li>
						{m.account_priv_w_keep()}
						<ul className="acc-bullets acc-bullets--nested">
							{view.terms.choicesKept.map((item) => (
								<li key={item.id}>
									{item.label}
									{view.choiceSummaries[item.id]
										? ` (${view.choiceSummaries[item.id]})`
										: null}
								</li>
							))}
						</ul>
					</li>
				</ul>
			</div>
		</Dialog>
	);
}

/**
 * The personalisation consent: what it changes, when it was given and under which terms, the
 * terms themselves while it is on, and the button that turns it on or withdraws it. Withdrawing
 * deletes what was recorded and ends with a receipt. Writing is the caller's.
 */
export function ConsentPanel({
	view,
	withdrawal,
	onWithdrawal,
	...handlers
}: {
	view: PrivacyView;
	withdrawal: Withdrawal;
	onWithdrawal: (next: Withdrawal) => void;
} & ConsentHandlers) {
	const toast = useToast();
	const [dialog, setDialog] = useState<"grant" | "withdraw" | null>(null);
	const { consent, terms } = view;
	const outdated = consent.granted && consent.version !== terms.version;
	const running = withdrawal.phase === "running";
	const everWithdrawn = view.history.some(
		(event) => event.action === "withdrawn",
	);
	const badge = running ? (
		<Badge icon="clock">{m.account_priv_withdrawing()}</Badge>
	) : consent.granted ? (
		<Badge icon="check">{m.account_priv_on()}</Badge>
	) : (
		<Badge icon="minus">{m.account_priv_off()}</Badge>
	);
	const fact = (label: string, value: React.ReactNode, className?: string) => (
		<div>
			<dt>{label}</dt>
			<dd className={className}>{value}</dd>
		</div>
	);
	const grant = async () => {
		setDialog(null);
		await handlers.onGrant?.();
		toast(m.account_priv_granted(), { tone: "pos" });
	};
	const withdraw = async () => {
		setDialog(null);
		if (!handlers.onWithdraw) return;
		onWithdrawal({ phase: "running" });
		const receipt = await handlers.onWithdraw();
		onWithdrawal({ phase: "done", receipt });
	};
	return (
		<AccPanel
			id="consent"
			title={m.account_priv_consent_title()}
			titleExtra={<span className="acc-inline-badge">{badge}</span>}
			actions={
				running ? undefined : consent.granted ? (
					<>
						{outdated ? (
							<Button
								variant="primary"
								disabled={!handlers.onGrant}
								onClick={() => setDialog("grant")}
							>
								{m.account_priv_review()}
							</Button>
						) : null}
						<Button
							id="acc-consent-action"
							variant="danger-ghost"
							iconStart="x-circle"
							disabled={!handlers.onWithdraw}
							onClick={() => setDialog("withdraw")}
						>
							{m.account_priv_withdraw()}
						</Button>
					</>
				) : (
					<Button
						variant="primary"
						iconStart="check"
						disabled={!handlers.onGrant}
						onClick={() => setDialog("grant")}
					>
						{m.account_priv_grant()}
					</Button>
				)
			}
		>
			<div className="acc-stack acc-gap-4">
				{outdated ? (
					<Banner
						tone="warn"
						title={withVersion(
							m.account_priv_outdated_title({ version: terms.version }),
						)}
						text={m.account_priv_outdated_text()}
					/>
				) : null}
				<ModesBlock terms={terms} granted={consent.granted} />
				<dl className="acc-kv">
					{fact(m.account_priv_terms(), consent.version, "t-num acc-version")}
					{fact(
						consent.granted
							? m.account_priv_granted_at()
							: everWithdrawn
								? m.account_priv_withdrawn_at()
								: m.account_priv_declined_at(),
						<time dateTime={consent.at}>{date(consent.at, "medium")}</time>,
					)}
					{consent.granted
						? fact(m.account_priv_recorded(), openedText(view.openedRecorded))
						: null}
				</dl>
				{consent.granted ? <TermsBlock terms={terms} /> : null}
				<ChoicesBlock
					terms={terms}
					summaries={view.choiceSummaries}
					prefix="acc-priv"
					links
				/>
				{consent.granted ? <WithdrawNote terms={terms} /> : null}
				{withdrawal.phase !== "idle" ? (
					<WithdrawalProgress view={view} state={withdrawal} />
				) : null}
			</div>
			<GrantDialog
				open={dialog === "grant"}
				onOpenChange={(open) => !open && setDialog(null)}
				view={view}
				onConfirm={grant}
			/>
			<WithdrawDialog
				open={dialog === "withdraw"}
				onOpenChange={(open) => !open && setDialog(null)}
				view={view}
				onConfirm={withdraw}
			/>
		</AccPanel>
	);
}
