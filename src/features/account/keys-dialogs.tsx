import { useEffect, useRef, useState } from "react";
import { Button } from "#/components/ui/actions";
import { Banner } from "#/components/ui/feedback/banner";
import { CopyButton } from "#/components/ui/feedback/copy";
import { Checkbox } from "#/components/ui/inputs/checkbox";
import { Field } from "#/components/ui/inputs/field";
import { Input } from "#/components/ui/inputs/input";
import { Select } from "#/components/ui/inputs/select";
import { Dialog } from "#/components/ui/overlays/dialog";
import { m } from "#/i18n/paraglide/messages.js";
import type { ApiKey, ApiKeyScope } from "./model";

const scopeText: Record<ApiKeyScope, () => string> = {
	"read:rankings": m.account_keys_scope_read_rankings,
	"read:repos": m.account_keys_scope_read_repos,
	"read:news": m.account_keys_scope_read_news,
	"read:digests": m.account_keys_scope_read_digests,
	"read:collections": m.account_keys_scope_read_collections,
};

/** What the member chose for a new key. */
export type KeyDraft = {
	name: string;
	scopes: ApiKeyScope[];
	/** Days until it stops working; 0 for a key that does not expire. */
	expiresInDays: number;
};

const folded = (text: string) => text.trim().toLocaleLowerCase();

/**
 * The form for a new key: a name that is not in use, at least one scope and an expiry. Checking
 * is here; making the key is the caller's, through `onSubmit`.
 */
export function CreateKeyDialog({
	open,
	onOpenChange,
	scopes,
	takenNames,
	onSubmit,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	scopes: ApiKeyScope[];
	takenNames: string[];
	onSubmit?: (draft: KeyDraft) => void;
}) {
	const [name, setName] = useState("");
	const [picked, setPicked] = useState<ApiKeyScope[]>(["read:rankings"]);
	const [expiry, setExpiry] = useState("90");
	const [nameError, setNameError] = useState<string | undefined>();
	const [scopeError, setScopeError] = useState(false);
	useEffect(() => {
		if (open) return;
		setName("");
		setPicked(["read:rankings"]);
		setExpiry("90");
		setNameError(undefined);
		setScopeError(false);
	}, [open]);
	const submit = () => {
		const value = name.trim();
		const problem = !value
			? m.account_keys_err_name()
			: takenNames.some((taken) => folded(taken) === folded(value))
				? m.account_keys_err_name_taken({ name: value })
				: undefined;
		setNameError(problem);
		setScopeError(picked.length === 0);
		if (problem || picked.length === 0) return;
		onSubmit?.({
			name: value,
			scopes: scopes.filter((scope) => picked.includes(scope)),
			expiresInDays: Number(expiry),
		});
	};
	return (
		<Dialog
			open={open}
			onOpenChange={onOpenChange}
			className="acc-dlg"
			title={m.account_keys_create_title()}
			actions={
				<>
					<Button onClick={() => onOpenChange(false)}>
						{m.ui_overlays_cancel()}
					</Button>
					<Button variant="primary" disabled={!onSubmit} onClick={submit}>
						{m.account_keys_create_action()}
					</Button>
				</>
			}
		>
			<form
				className="acc-stack acc-form"
				noValidate
				onSubmit={(event) => {
					event.preventDefault();
					submit();
				}}
			>
				<Field
					label={m.account_keys_name()}
					hint={m.account_keys_name_help()}
					error={nameError}
				>
					<Input
						value={name}
						maxLength={40}
						autoComplete="off"
						placeholder={m.account_keys_name_ph()}
						onChange={(event) => {
							setName(event.target.value);
							setNameError(undefined);
						}}
					/>
				</Field>
				<fieldset className="acc-fieldset">
					<legend>{m.account_keys_scopes()}</legend>
					<p className="t-sm t-muted">{m.account_keys_scopes_help()}</p>
					<div className="acc-stack acc-gap-3">
						{scopes.map((scope) => (
							<Checkbox
								key={scope}
								className="acc-check"
								label={scope}
								help={scopeText[scope]()}
								checked={picked.includes(scope)}
								onCheckedChange={(on) => {
									setScopeError(false);
									setPicked((current) =>
										on
											? [...current, scope]
											: current.filter((item) => item !== scope),
									);
								}}
							/>
						))}
					</div>
					{scopeError ? (
						<p className="acc-pick-error" role="alert">
							{m.account_keys_err_scopes()}
						</p>
					) : null}
				</fieldset>
				<Field label={m.account_keys_expiry()}>
					<Select
						value={expiry}
						onValueChange={setExpiry}
						options={[
							{ value: "30", label: m.account_keys_exp30() },
							{ value: "90", label: m.account_keys_exp90() },
							{ value: "365", label: m.account_keys_exp365() },
							{ value: "0", label: m.account_keys_exp_never() },
						]}
					/>
				</Field>
				{expiry === "0" ? (
					<p className="t-caption t-warn">{m.account_keys_exp_never_warn()}</p>
				) : null}
				<button type="submit" hidden tabIndex={-1}>
					{m.account_keys_create_action()}
				</button>
			</form>
		</Dialog>
	);
}

/**
 * Shows a key's full text once, in a dialog that cannot be dismissed by accident: it closes only
 * after the member says they stored it. The caller drops the secret when this closes.
 */
export function RevealKeyDialog({
	secret,
	name,
	rotated,
	onDone,
}: {
	secret: string | null;
	name: string;
	rotated: boolean;
	onDone: () => void;
}) {
	const [stored, setStored] = useState(false);
	const value = useRef<HTMLElement>(null);
	useEffect(() => {
		if (secret === null) setStored(false);
	}, [secret]);
	return (
		<Dialog
			open={secret !== null}
			onOpenChange={() => {}}
			dismissible={false}
			className="acc-dlg"
			title={m.account_keys_reveal_title()}
			actions={
				<Button variant="primary" disabled={!stored} onClick={onDone}>
					{m.account_keys_reveal_done()}
				</Button>
			}
		>
			<div className="acc-stack acc-gap-4">
				<Banner
					tone="warn"
					title={m.account_keys_reveal_warn_title()}
					text={m.account_keys_reveal_warn()}
				/>
				<p>
					{rotated
						? m.account_keys_reveal_rotated({ name })
						: m.account_keys_reveal_for({ name })}
				</p>
				<span className="sr-only" id="acc-secret-name">
					{m.account_keys_secret_label()}
				</span>
				<div className="acc-secret">
					<code
						ref={value}
						className="acc-secret__value"
						// biome-ignore lint/a11y/noNoninteractiveTabindex: the key must be selectable by keyboard.
						tabIndex={0}
						aria-describedby="acc-secret-name"
					>
						{secret}
					</code>
					<CopyButton
						text={secret ?? ""}
						source={value}
						label={m.account_keys_copy()}
					/>
				</div>
				<Checkbox
					className="acc-check"
					label={m.account_keys_reveal_ack()}
					checked={stored}
					onCheckedChange={setStored}
				/>
			</div>
		</Dialog>
	);
}

/**
 * Revoking cannot be undone, so it asks for the key's name to be typed first. The caller revokes
 * when this confirms.
 */
export function RevokeKeyDialog({
	target,
	onCancel,
	onConfirm,
}: {
	target: ApiKey | null;
	onCancel: () => void;
	onConfirm: (key: ApiKey) => void;
}) {
	const [typed, setTyped] = useState("");
	useEffect(() => {
		if (!target) setTyped("");
	}, [target]);
	const matches = target !== null && typed.trim() === target.name;
	return (
		<Dialog
			open={target !== null}
			onOpenChange={(open) => {
				if (!open) onCancel();
			}}
			size="sm"
			className="acc-dlg"
			title={m.account_keys_revoke_title({ name: target?.name ?? "" })}
			actions={
				<>
					<Button onClick={onCancel}>{m.ui_overlays_cancel()}</Button>
					<Button
						variant="danger"
						disabled={!matches}
						onClick={() => target && onConfirm(target)}
					>
						{m.account_keys_revoke_action()}
					</Button>
				</>
			}
		>
			<form
				className="acc-stack"
				noValidate
				onSubmit={(event) => {
					event.preventDefault();
					if (matches && target) onConfirm(target);
				}}
			>
				<p>{m.account_keys_revoke_text()}</p>
				<ul className="acc-bullets">
					<li>{m.account_keys_revoke_now()}</li>
					<li>{m.account_keys_revoke_no_undo()}</li>
				</ul>
				<Field label={m.account_typed_label()}>
					<p className="acc-phrase" id="acc-revoke-phrase">
						{target?.name}
					</p>
					<Input
						value={typed}
						autoComplete="off"
						spellCheck={false}
						aria-describedby="acc-revoke-phrase"
						onChange={(event) => setTyped(event.target.value)}
					/>
				</Field>
			</form>
		</Dialog>
	);
}
