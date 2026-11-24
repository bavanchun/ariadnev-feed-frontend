import { useState } from "react";
import { Button } from "#/components/ui/actions";
import { Banner } from "#/components/ui/feedback/banner";
import { Field, Input, Select, Textarea } from "#/components/ui/inputs";
import { Dialog } from "#/components/ui/overlays/dialog";
import { m } from "#/i18n/paraglide/messages.js";
import { topicName } from "./admin-parts";
import type { SourceRowView, TopicKey } from "./model";

export type SourceFormValues = {
	name: string;
	url: string;
	/** "auto" leaves the language to the test fetch. */
	lang: "auto" | "vi" | "en";
	topic: TopicKey;
	licence: string;
};

/** What the dialog is for: a new source, an edit, or the approval of one that has no licence note. */
export type SourceDialogMode = "add" | "edit" | "approve";

const topics = Object.keys(topicName) as TopicKey[];

type Errors = Partial<Record<"name" | "url" | "licence", string>>;

function urlError(raw: string, taken: string[]): string | undefined {
	const value = raw.trim();
	if (!value) return m.admin_src_err_url_required();
	let parsed: URL;
	try {
		parsed = new URL(value);
	} catch {
		return m.admin_src_err_url_invalid();
	}
	if (parsed.protocol !== "https:" && parsed.protocol !== "http:")
		return m.admin_src_err_url_scheme();
	if (taken.includes(value.toLowerCase())) return m.admin_src_err_duplicate();
	return undefined;
}

/**
 * Adds, edits or approves a source. It validates what it can know alone (name, URL, licence note)
 * and hands the values to `onSave`; whether anything is written is the caller's business.
 */
export function SourceDialog({
	mode,
	source,
	otherUrls,
	onSave,
	onTest,
	onClose,
}: {
	mode: SourceDialogMode;
	source: SourceRowView | null;
	/** The URLs of the other sources, to refuse a duplicate. */
	otherUrls: string[];
	onSave?: (values: SourceFormValues, approve: boolean) => void;
	onTest?: (url: string) => void;
	onClose: () => void;
}) {
	const [values, setValues] = useState<SourceFormValues>({
		name: source?.name ?? "",
		url: source?.url ?? "",
		lang: source?.lang ?? "auto",
		topic: source?.topic ?? topics[0] ?? "ai",
		licence: source?.licence ?? "",
	});
	const [errors, setErrors] = useState<Errors>({});
	const set = <K extends keyof SourceFormValues>(
		key: K,
		value: SourceFormValues[K],
	) => setValues((current) => ({ ...current, [key]: value }));
	const taken = otherUrls.map((url) => url.toLowerCase());

	function submit(approve: boolean, requireLicence: boolean) {
		const next: Errors = {};
		if (values.name.trim().length < 2) next.name = m.admin_src_err_name();
		const url = urlError(values.url, taken);
		if (url) next.url = url;
		if (requireLicence && values.licence.trim().length < 8)
			next.licence = m.admin_src_err_licence();
		setErrors(next);
		if (Object.keys(next).length) return;
		onSave?.(
			{
				...values,
				name: values.name.trim(),
				url: values.url.trim(),
				licence: values.licence.trim(),
			},
			approve,
		);
		onClose();
	}

	const name = source?.name ?? "";
	const title =
		mode === "approve"
			? m.admin_src_dlg_approve_title({ name })
			: mode === "edit"
				? m.admin_src_dlg_edit_title({ name })
				: m.admin_src_dlg_add_title();

	return (
		<Dialog
			open
			onOpenChange={(open) => !open && onClose()}
			size="lg"
			title={title}
			actions={
				<>
					<Button onClick={onClose}>{m.ui_overlays_cancel()}</Button>
					{mode === "approve" ? (
						<Button
							variant="primary"
							iconStart="check"
							onClick={() => submit(true, true)}
						>
							{m.admin_src_dlg_approve()}
						</Button>
					) : mode === "edit" ? (
						<Button
							variant="primary"
							onClick={() => submit(false, source?.status === "approved")}
						>
							{m.admin_src_dlg_save()}
						</Button>
					) : (
						<>
							<Button onClick={() => submit(false, false)}>
								{m.admin_src_dlg_save_pending()}
							</Button>
							<Button variant="primary" onClick={() => submit(true, true)}>
								{m.admin_src_dlg_save_approve()}
							</Button>
						</>
					)}
				</>
			}
		>
			<div className="adm-src-form">
				{mode === "approve" ? (
					<Banner
						tone="neutral"
						title={m.admin_src_dlg_approve_note_title()}
						text={m.admin_src_dlg_approve_note()}
					/>
				) : null}
				<div className="form-grid">
					<Field label={m.admin_src_dlg_name()} error={errors.name}>
						<Input
							type="text"
							maxLength={80}
							autoComplete="off"
							value={values.name}
							onChange={(event) => set("name", event.target.value)}
						/>
					</Field>
					<Field
						label={m.admin_src_dlg_url()}
						hint={m.admin_src_dlg_url_help()}
						error={errors.url}
					>
						<Input
							mono
							type="url"
							inputMode="url"
							placeholder="https://example.vn/rss.xml"
							autoComplete="off"
							spellCheck={false}
							value={values.url}
							onChange={(event) => set("url", event.target.value)}
						/>
					</Field>
				</div>
				<div className="form-grid">
					<Field label={m.admin_src_dlg_lang()}>
						<Select
							value={values.lang}
							onValueChange={(next) =>
								set("lang", next as "auto" | "vi" | "en")
							}
							options={[
								{ value: "auto", label: m.admin_src_dlg_lang_auto() },
								{ value: "vi", label: m.core_lang_vi() },
								{ value: "en", label: m.core_lang_en() },
							]}
						/>
					</Field>
					<Field label={m.admin_src_dlg_topic()}>
						<Select
							value={values.topic}
							onValueChange={(next) => set("topic", next as TopicKey)}
							options={topics.map((topic) => ({
								value: topic,
								label: topicName[topic](),
							}))}
						/>
					</Field>
				</div>
				<Field
					label={m.admin_src_dlg_licence()}
					hint={m.admin_src_dlg_licence_help()}
					optional={mode === "add"}
					error={errors.licence}
				>
					<Textarea
						rows={3}
						maxLength={400}
						placeholder={m.admin_src_dlg_licence_ph()}
						value={values.licence}
						onChange={(event) => set("licence", event.target.value)}
					/>
				</Field>
				<div className="adm-test-row">
					<Button
						size="sm"
						iconStart="play"
						onClick={() => onTest?.(values.url.trim())}
					>
						{m.admin_src_dlg_test()}
					</Button>
					<span className="t-caption">{m.admin_src_dlg_test_help()}</span>
				</div>
			</div>
		</Dialog>
	);
}
