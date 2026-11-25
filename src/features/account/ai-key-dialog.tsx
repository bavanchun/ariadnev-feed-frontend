import { useEffect, useState } from "react";
import { Icon } from "#/components/icon/icon";
import { Button, IconButton } from "#/components/ui/actions";
import { Field } from "#/components/ui/inputs/field";
import { Input } from "#/components/ui/inputs/input";
import { Select } from "#/components/ui/inputs/select";
import { Dialog } from "#/components/ui/overlays/dialog";
import { m } from "#/i18n/paraglide/messages.js";
import { EndpointField } from "./endpoint-field";
import type { AiProvider } from "./model";
import { checkEndpoint } from "./ssrf";

/** What the member entered for a provider; `key` is empty when an existing key is kept. */
export type AiKeyDraft = { key: string; model: string; baseUrl: string | null };

export const providerName = (provider: AiProvider) =>
	provider.id === "openai-compatible"
		? m.account_ai_compatible()
		: provider.name;

/**
 * Adds or replaces a provider's key: the key (hidden until asked), the model and, for the member's
 * own server, an address that is checked as it is typed. The key leaves this form only through
 * `onSubmit`, and the form forgets it when it closes.
 */
export function AiKeyDialog({
	provider,
	onCancel,
	onSubmit,
}: {
	provider: AiProvider | null;
	onCancel: () => void;
	onSubmit?: (provider: AiProvider, draft: AiKeyDraft) => void;
}) {
	const [key, setKey] = useState("");
	const [shown, setShown] = useState(false);
	const [model, setModel] = useState("");
	const [url, setUrl] = useState("");
	const [errors, setErrors] = useState<{
		key?: string;
		model?: string;
		url?: string;
	}>({});
	useEffect(() => {
		setKey("");
		setShown(false);
		setErrors({});
		setModel(provider?.model ?? provider?.models[0] ?? "");
		setUrl(provider?.baseUrl ?? "");
	}, [provider]);
	if (!provider) {
		return <Dialog open={false} onOpenChange={onCancel} title="" />;
	}
	const compat = provider.id === "openai-compatible";
	const freeModel = compat || provider.id === "openrouter";
	const prefix = provider.keyPrefix;
	const trimmed = key.trim();
	const mismatch = prefix && trimmed.length > 6 && !trimmed.startsWith(prefix);
	const submit = () => {
		const next: typeof errors = {};
		if (compat) {
			const verdict = checkEndpoint(url);
			if (!verdict.ok) next.url = verdict.message;
		}
		if (!compat && !trimmed && !provider.configured) {
			next.key = m.account_ai_err_key();
		} else if (trimmed && trimmed.length < 20) {
			next.key = m.account_ai_err_key_short();
		}
		if (freeModel && !model.trim()) next.model = m.account_ai_err_model();
		setErrors(next);
		if (Object.keys(next).length) return;
		onSubmit?.(provider, {
			key: trimmed,
			model: model.trim(),
			baseUrl: compat ? url.trim() : null,
		});
	};
	const label = providerName(provider);
	return (
		<Dialog
			open
			onOpenChange={(open) => {
				if (!open) onCancel();
			}}
			size={compat ? "lg" : "md"}
			className="acc-dlg"
			title={
				provider.configured
					? m.account_ai_replace_title({ name: label })
					: m.account_ai_add_title({ name: label })
			}
			actions={
				<>
					<Button onClick={onCancel}>{m.ui_overlays_cancel()}</Button>
					<Button variant="primary" disabled={!onSubmit} onClick={submit}>
						{m.account_ai_save_key()}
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
				{compat ? (
					<EndpointField
						label={m.account_ai_base_url()}
						hint={m.account_ai_base_url_help()}
						value={url}
						onChange={(value) => {
							setUrl(value);
							setErrors((current) => ({ ...current, url: undefined }));
						}}
						error={errors.url}
					/>
				) : null}
				<Field
					label={m.account_ai_key()}
					optional={compat}
					hint={
						provider.configured
							? m.account_ai_key_replace_help()
							: m.account_ai_key_help()
					}
					error={errors.key}
				>
					<span className="av-input-wrap av-input-wrap--end acc-keywrap">
						<Input
							mono
							type={shown ? "text" : "password"}
							autoComplete="off"
							spellCheck={false}
							placeholder={prefix ? `${prefix}…` : ""}
							value={key}
							onChange={(event) => {
								setKey(event.target.value);
								setErrors((current) => ({ ...current, key: undefined }));
							}}
						/>
						<span className="av-input-wrap__end">
							<IconButton
								icon={shown ? "eye-off" : "eye"}
								size="sm"
								label={
									shown ? m.account_ai_hide_key() : m.account_ai_show_key()
								}
								onClick={() => setShown(!shown)}
							/>
						</span>
					</span>
				</Field>
				<p className="t-caption t-warn" role="status">
					{mismatch ? m.account_ai_prefix_warn({ name: label, prefix }) : ""}
				</p>
				<Field
					label={m.account_ai_model()}
					hint={
						freeModel
							? m.account_ai_model_free_help()
							: m.account_ai_model_help()
					}
					error={errors.model}
				>
					{freeModel ? (
						<Input
							mono
							autoComplete="off"
							spellCheck={false}
							placeholder={
								compat ? "llama3.1:8b" : "meta-llama/llama-3.1-8b-instruct"
							}
							value={model}
							onChange={(event) => {
								setModel(event.target.value);
								setErrors((current) => ({ ...current, model: undefined }));
							}}
						/>
					) : (
						<Select
							value={model}
							onValueChange={setModel}
							options={provider.models.map((name) => ({
								value: name,
								label: name,
							}))}
						/>
					)}
				</Field>
				<p className="t-caption">{m.account_ai_store_note()}</p>
				<button type="submit" hidden tabIndex={-1}>
					{m.account_ai_save_key()}
				</button>
			</form>
		</Dialog>
	);
}

export function AiStatusIcon({ ok }: { ok: boolean }) {
	return <Icon name={ok ? "check-circle" : "alert-circle"} size={16} />;
}
