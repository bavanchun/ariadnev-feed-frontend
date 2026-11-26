import { useEffect, useState } from "react";
import { Button } from "#/components/ui/actions";
import { Field } from "#/components/ui/inputs/field";
import { Input } from "#/components/ui/inputs/input";
import { Textarea } from "#/components/ui/inputs/textarea";
import { Dialog } from "#/components/ui/overlays/dialog";
import { m } from "#/i18n/paraglide/messages.js";

const nameLimit = 60;
const descriptionLimit = 200;

export type CollectionDraft = { name: string; description: string };

/**
 * The create and rename dialog. It checks that the name is not empty and not already used, says
 * so on the field, and hands the draft to `onSubmit` once it is valid. The caller closes it.
 */
export function CollectionDialog({
	open,
	onOpenChange,
	editing,
	takenNames,
	onSubmit,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** The collection being renamed; absent when creating. */
	editing?: CollectionDraft & { id: string };
	/** Names the member already uses, compared without case or accents by the caller. */
	takenNames: string[];
	onSubmit?: (draft: CollectionDraft) => void;
}) {
	const [name, setName] = useState(editing?.name ?? "");
	const [description, setDescription] = useState(editing?.description ?? "");
	const [error, setError] = useState<string | undefined>();

	// A closed dialog forgets what was typed, so the next opening starts clean.
	useEffect(() => {
		if (open) return;
		setName(editing?.name ?? "");
		setDescription(editing?.description ?? "");
		setError(undefined);
	}, [open, editing]);

	const validate = (): string | undefined => {
		const value = name.trim();
		if (!value) return m.account_coll_err_empty();
		const clash = takenNames.some(
			(taken) =>
				taken.trim().toLocaleLowerCase() === value.toLocaleLowerCase() &&
				taken !== editing?.name,
		);
		return clash ? m.account_coll_err_taken({ name: value }) : undefined;
	};
	const submit = () => {
		const problem = validate();
		setError(problem);
		if (problem) return;
		onSubmit?.({ name: name.trim(), description: description.trim() });
	};

	return (
		<Dialog
			open={open}
			onOpenChange={onOpenChange}
			className="acc-dlg"
			title={editing ? m.account_coll_edit_title() : m.account_coll_new_title()}
			actions={
				<>
					<Button onClick={() => onOpenChange(false)}>
						{m.ui_overlays_cancel()}
					</Button>
					<Button variant="primary" disabled={!onSubmit} onClick={submit}>
						{editing ? m.account_coll_save_changes() : m.account_coll_create()}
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
					label={m.account_coll_name()}
					hint={m.account_coll_name_help()}
					error={error}
				>
					<Input
						value={name}
						maxLength={nameLimit}
						autoComplete="off"
						onChange={(event) => {
							setName(event.target.value);
							if (error) setError(undefined);
						}}
					/>
				</Field>
				<Field
					label={m.account_coll_desc()}
					optional
					counter={{ count: description.length, max: descriptionLimit }}
				>
					<Textarea
						rows={3}
						value={description}
						maxLength={descriptionLimit}
						onChange={(event) => setDescription(event.target.value)}
					/>
				</Field>
				<button type="submit" hidden tabIndex={-1}>
					{m.account_coll_create()}
				</button>
			</form>
		</Dialog>
	);
}
