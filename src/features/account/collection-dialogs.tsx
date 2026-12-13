import { useEffect, useMemo, useState } from "react";
import { Icon } from "#/components/icon/icon";
import { Button } from "#/components/ui/actions";
import { Badge } from "#/components/ui/display/badge";
import { CopyButton } from "#/components/ui/feedback/copy";
import { useToast } from "#/components/ui/feedback/toast";
import { Checkbox } from "#/components/ui/inputs/checkbox";
import { Input } from "#/components/ui/inputs/input";
import { SearchInput } from "#/components/ui/inputs/search-input";
import { Switch } from "#/components/ui/inputs/switch";
import { Dialog } from "#/components/ui/overlays/dialog";
import { m } from "#/i18n/paraglide/messages.js";
import type { CollectionCandidate } from "./model";

const folded = (text: string) =>
	text
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.replace(/đ/g, "d")
		.replace(/Đ/g, "D")
		.toLowerCase();

/**
 * Picks tracked repositories to put into a collection: a search, a checkable list with the saved
 * ones marked, and a message when nothing is chosen. The caller writes and closes.
 */
export function AddReposDialog({
	open,
	onOpenChange,
	name,
	candidates,
	onAdd,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	name: string;
	candidates: CollectionCandidate[];
	onAdd?: (ids: string[]) => void;
}) {
	const [query, setQuery] = useState("");
	const [chosen, setChosen] = useState<string[]>([]);
	const [error, setError] = useState(false);
	useEffect(() => {
		if (open) return;
		setQuery("");
		setChosen([]);
		setError(false);
	}, [open]);
	const shown = useMemo(() => {
		const needle = folded(query.trim());
		return candidates
			.filter(
				(repo) =>
					!needle || folded(`${repo.id} ${repo.description}`).includes(needle),
			)
			.sort(
				(a, b) => Number(b.saved) - Number(a.saved) || b.weekGain - a.weekGain,
			);
	}, [candidates, query]);
	return (
		<Dialog
			open={open}
			onOpenChange={onOpenChange}
			size="lg"
			className="acc-dlg"
			title={m.account_add_repos_title({ name })}
			actions={
				<>
					<Button onClick={() => onOpenChange(false)}>
						{m.ui_overlays_cancel()}
					</Button>
					<Button
						variant="primary"
						disabled={!onAdd}
						onClick={() => {
							if (!chosen.length) {
								setError(true);
								return;
							}
							onAdd?.(chosen);
						}}
					>
						{m.account_add_repos_add()}
					</Button>
				</>
			}
		>
			<div className="acc-stack acc-gap-3">
				<SearchInput
					placeholder={m.account_add_repos_search()}
					aria-label={m.account_add_repos_search()}
					autoComplete="off"
					value={query}
					onChange={(event) => setQuery(event.currentTarget.value)}
				/>
				<div className="acc-pick-list">
					{!candidates.length ? (
						<p className="t-sm t-muted acc-pad">{m.account_add_repos_all()}</p>
					) : !shown.length ? (
						<p className="t-sm t-muted acc-pad">
							{m.account_add_repos_no_match()}
						</p>
					) : (
						<ul className="list list--divided">
							{shown.map((repo) => (
								<li key={repo.id}>
									{/* biome-ignore lint/a11y/noLabelWithoutControl: the checkbox is a Base UI control inside the label; the label makes the whole row its target. */}
									<label className="list-row acc-pick">
										<Checkbox
											aria-label={m.account_saved_select_one({ repo: repo.id })}
											checked={chosen.includes(repo.id)}
											onCheckedChange={(on) => {
												setError(false);
												setChosen((current) =>
													on
														? [...current, repo.id]
														: current.filter((id) => id !== repo.id),
												);
											}}
										/>
										<span className="list-row__main">
											<span className="t-repo t-truncate">{repo.id}</span>
											<span className="list-row__meta">{repo.description}</span>
										</span>
										{repo.saved ? (
											<span className="list-row__end">
												<Badge tone="brand">
													{m.account_add_repos_saved()}
												</Badge>
											</span>
										) : null}
									</label>
								</li>
							))}
						</ul>
					)}
				</div>
				{error ? (
					<p className="acc-pick-error" role="alert">
						<Icon name="alert-circle" size={14} />
						<span>{m.account_add_repos_none()}</span>
					</p>
				) : null}
			</div>
		</Dialog>
	);
}

/**
 * Turns the public read-only link on and off, shows it with a copy button, says what viewers
 * see, and makes a new link when the old one should stop working.
 */
export function ShareDialog({
	open,
	onOpenChange,
	shareUrl,
	onToggle,
	onRotate,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	shareUrl: string | null;
	onToggle?: (on: boolean) => void;
	onRotate?: () => void;
}) {
	const toast = useToast();
	const on = shareUrl !== null;
	return (
		<Dialog
			open={open}
			onOpenChange={onOpenChange}
			className="acc-dlg"
			title={m.account_share_title()}
			actions={
				<Button onClick={() => onOpenChange(false)}>
					{m.ui_overlays_close()}
				</Button>
			}
		>
			<div className="acc-stack acc-share">
				<Switch
					label={m.account_share_toggle()}
					help={m.account_share_toggle_help()}
					checked={on}
					disabled={!onToggle}
					onCheckedChange={(next) => {
						onToggle?.(next);
						toast(next ? m.account_share_on() : m.account_share_off(), {
							tone: next ? "pos" : "neutral",
						});
					}}
				/>
				{shareUrl ? (
					<>
						<div className="acc-copyrow">
							<Input
								mono
								readOnly
								value={shareUrl}
								aria-label={m.account_share_link()}
								onFocus={(event) => event.currentTarget.select()}
							/>
							<CopyButton text={shareUrl} label={m.account_share_copy()} />
						</div>
						<ul className="acc-bullets">
							<li>{m.account_share_sees()}</li>
							<li>{m.account_share_cannot()}</li>
						</ul>
						<div className="acc-cluster">
							<Button
								size="sm"
								variant="ghost"
								iconStart="refresh"
								disabled={!onRotate}
								onClick={() => {
									onRotate?.();
									toast(m.account_share_rotated(), { tone: "pos" });
								}}
							>
								{m.account_share_rotate()}
							</Button>
						</div>
					</>
				) : null}
			</div>
		</Dialog>
	);
}
