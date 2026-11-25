import { useEffect, useRef, useState } from "react";
import { Icon } from "#/components/icon/icon";
import { Button } from "#/components/ui/actions";
import { Badge } from "#/components/ui/display/badge";
import { Card } from "#/components/ui/display/card";
import { Delta } from "#/components/ui/display/delta";
import { Progress } from "#/components/ui/display/progress";
import { Banner } from "#/components/ui/feedback/banner";
import { Checkbox } from "#/components/ui/inputs/checkbox";
import { Select } from "#/components/ui/inputs/select";
import { EmptyState } from "#/components/ui/states/empty-state";
import { ButtonLink } from "#/features/landing/button-link";
import { m } from "#/i18n/paraglide/messages.js";
import { number } from "#/lib/format";
import { AccountPage } from "./account-page";
import type { ImportJob, ImportStarsView, RepoSummary } from "./model";
import { plural } from "./plural";
import { LangBadge, Stars } from "./repo-parts";

const steps = ["connect", "read", "review", "done"] as const;
const stepLabel = {
	connect: m.account_imp_step_connect,
	read: m.account_imp_step_read,
	review: m.account_imp_step_review,
	done: m.account_imp_step_done,
};
const stepOf: Record<ImportJob["phase"], number> = {
	connect: 0,
	running: 1,
	error: 1,
	review: 2,
	done: 3,
};

/** What the member chose for one repository: whether to save it and into which collection. */
export type ImportPick = { id: string; collectionId: string };

/** The write handlers of the import; an absent handler leaves its control disabled. */
export type ImportHandlers = {
	onStart?: () => void;
	onCancel?: () => void;
	onRetry?: () => void;
	/** Back to the first step. */
	onRestart?: () => void;
	onSave?: (picks: ImportPick[]) => void;
};

function Steps({ phase }: { phase: ImportJob["phase"] }) {
	const current = stepOf[phase];
	return (
		<ol className="acc-steps" aria-label={m.account_imp_steps_label()}>
			{steps.map((step, index) => {
				const state =
					index < current ? "done" : index === current ? "current" : "todo";
				return (
					<li
						key={step}
						className={`acc-steps__item is-${state}`}
						aria-current={state === "current" ? "step" : undefined}
					>
						<span className="acc-steps__mark" aria-hidden="true">
							{state === "done" ? (
								<Icon name="check" size={14} />
							) : (
								number(index + 1)
							)}
						</span>
						<span className="acc-steps__label">
							{stepLabel[step]()}
							{state === "done" ? (
								<span className="sr-only"> {m.account_imp_step_done_sr()}</span>
							) : null}
						</span>
					</li>
				);
			})}
		</ol>
	);
}

function ConnectStep({
	view,
	onStart,
}: { view: ImportStarsView } & Pick<ImportHandlers, "onStart">) {
	const linked = view.githubAccount !== null;
	return (
		<>
			<h2 className="t-h3" id="acc-imp-h" tabIndex={-1}>
				{linked ? m.account_imp_ready_title() : m.account_imp_connect_title()}
			</h2>
			<p className="t-secondary acc-measure">{m.account_imp_connect_text()}</p>
			<ul className="acc-bullets">
				<li>{m.account_imp_scope_read()}</li>
				<li>{m.account_imp_scope_no_write()}</li>
				<li>{m.account_imp_scope_only()}</li>
			</ul>
			{linked ? (
				<div className="acc-linked">
					<Icon name="github" size={18} />
					<span>
						{m.account_imp_linked_as({ account: view.githubAccount ?? "" })}
					</span>
					<Badge icon="check">{m.account_imp_linked()}</Badge>
				</div>
			) : (
				<Banner tone="info" text={m.account_imp_not_linked()} />
			)}
			<div className="acc-cluster">
				<Button
					variant="primary"
					iconStart={linked ? "download" : "github"}
					disabled={!onStart}
					onClick={onStart}
				>
					{linked ? m.account_imp_start() : m.account_imp_connect()}
				</Button>
			</div>
		</>
	);
}

function RunningStep({
	job,
	onCancel,
}: {
	job: Extract<ImportJob, { phase: "running" }>;
} & Pick<ImportHandlers, "onCancel">) {
	const counters: [string, number, boolean][] = [
		[m.account_imp_c_read(), job.read, false],
		[m.account_imp_c_new(), job.fresh, true],
		[m.account_imp_c_already(), job.already, false],
		[m.account_imp_c_skipped(), job.skipped, false],
	];
	return (
		<>
			<h2 className="t-h3" id="acc-imp-h" tabIndex={-1}>
				{m.account_imp_reading_title()}
			</h2>
			<p className="t-secondary" role="status">
				{job.waiting > 0
					? m.account_imp_waiting({ s: number(job.waiting) })
					: m.account_imp_reading({
							page: number(job.page),
							pages: number(job.pages),
						})}
			</p>
			<Progress
				size="lg"
				tone={job.waiting > 0 ? "warn" : undefined}
				value={job.total ? (job.read / job.total) * 100 : 0}
				label={m.account_imp_progress_label()}
			/>
			<dl className="acc-counters">
				{counters.map(([label, value, positive]) => (
					<div key={label} className="acc-counter__item">
						<dt>{label}</dt>
						<dd
							className={`acc-counter__value t-num${positive ? " t-pos" : ""}`}
						>
							{number(value)}
						</dd>
					</div>
				))}
			</dl>
			<div className="acc-cluster">
				<Button variant="ghost" disabled={!onCancel} onClick={onCancel}>
					{m.account_imp_cancel()}
				</Button>
			</div>
		</>
	);
}

function ErrorStep({
	job,
	onRetry,
	onRestart,
}: {
	job: Extract<ImportJob, { phase: "error" }>;
} & Pick<ImportHandlers, "onRetry" | "onRestart">) {
	return (
		<>
			<h2 className="t-h3" id="acc-imp-h" tabIndex={-1}>
				{m.account_imp_error_title()}
			</h2>
			<Banner
				tone="neg"
				title={m.account_imp_error_banner({ code: job.code })}
				text={m.account_imp_error_text({
					n: number(job.read),
					total: number(job.total),
				})}
			/>
			<div className="acc-cluster">
				<Button
					variant="primary"
					iconStart="refresh"
					disabled={!onRetry}
					onClick={onRetry}
				>
					{m.account_imp_retry()}
				</Button>
				<Button variant="ghost" disabled={!onRestart} onClick={onRestart}>
					{m.account_imp_back()}
				</Button>
			</div>
		</>
	);
}

function RepoMeta({ repo }: { repo: RepoSummary }) {
	return (
		<span className="acc-imp-row__meta t-sm t-muted">
			<LangBadge language={repo.language} />
			<Stars count={repo.stars} />
			<Delta value={repo.weekGain} />
		</span>
	);
}

function ReviewStep({
	job,
	collections,
	onSave,
	onRestart,
}: {
	job: Extract<ImportJob, { phase: "review" }>;
	collections: ImportStarsView["collections"];
} & Pick<ImportHandlers, "onSave" | "onRestart">) {
	const skipped = job.untracked + job.archived + job.unavailable;
	const [picks, setPicks] = useState(() =>
		Object.fromEntries(
			job.matched.map((repo) => [repo.id, { on: true, collectionId: "" }]),
		),
	);
	const [bulk, setBulk] = useState("");
	const options = [
		{ value: "", label: m.account_imp_only_save() },
		...collections.map((c) => ({ value: c.id, label: c.name })),
	];
	const chosen = job.matched.filter((repo) => picks[repo.id]?.on);
	const allOn = chosen.length === job.matched.length;
	return (
		<>
			<h2 className="t-h3" id="acc-imp-h" tabIndex={-1}>
				{m.account_imp_review_title()}
			</h2>
			<p className="t-secondary">
				{m.account_imp_review_summary({
					read: number(job.total),
					fresh: plural(
						job.matched.length,
						m.account_imp_repo_count_one,
						m.account_imp_repo_count_other,
					),
					already: number(job.alreadyIds.length),
					skipped: number(skipped),
				})}
			</p>
			{job.matched.length === 0 ? (
				<EmptyState
					icon="check-circle"
					headingLevel="h3"
					title={m.account_imp_nothing_new()}
					text={m.account_imp_nothing_new_text()}
					actions={
						<ButtonLink href="/saved" variant="primary">
							{m.account_imp_to_saved()}
						</ButtonLink>
					}
				/>
			) : (
				<>
					<div className="acc-imp-tools">
						<Checkbox
							label={m.account_imp_select_all()}
							checked={allOn}
							indeterminate={chosen.length > 0 && !allOn}
							className="acc-check"
							onCheckedChange={(on) =>
								setPicks(
									Object.fromEntries(
										job.matched.map((repo) => [
											repo.id,
											{
												...picks[repo.id],
												on,
												collectionId: picks[repo.id]?.collectionId ?? "",
											},
										]),
									),
								)
							}
						/>
						<div className="acc-imp-bulk">
							<span className="acc-toolbar__label">
								{m.account_imp_bulk_label()}
							</span>
							<Select
								aria-label={m.account_imp_bulk_label()}
								options={options}
								value={bulk}
								onValueChange={setBulk}
							/>
							<Button
								size="sm"
								onClick={() =>
									setPicks(
										Object.fromEntries(
											job.matched.map((repo) => [
												repo.id,
												{
													on: picks[repo.id]?.on ?? false,
													collectionId: picks[repo.id]?.on
														? bulk
														: (picks[repo.id]?.collectionId ?? ""),
												},
											]),
										),
									)
								}
							>
								{m.account_imp_apply()}
							</Button>
						</div>
					</div>
					<ul className="acc-imp-list">
						{job.matched.map((repo) => {
							const pick = picks[repo.id] ?? { on: false, collectionId: "" };
							return (
								<li
									key={repo.id}
									className={`acc-imp-row${pick.on ? "" : " is-off"}`}
								>
									<Checkbox
										aria-label={m.account_saved_select_one({ repo: repo.id })}
										checked={pick.on}
										onCheckedChange={(on) =>
											setPicks({ ...picks, [repo.id]: { ...pick, on } })
										}
									/>
									<div className="acc-imp-row__main">
										<span className="t-repo t-truncate" title={repo.id}>
											{repo.id}
										</span>
										<RepoMeta repo={repo} />
									</div>
									<div className="acc-imp-row__coll">
										<Select
											size="sm"
											aria-label={m.account_imp_coll_for({ repo: repo.id })}
											options={options}
											value={pick.collectionId}
											disabled={!pick.on}
											onValueChange={(collectionId) =>
												setPicks({
													...picks,
													[repo.id]: { ...pick, collectionId },
												})
											}
										/>
									</div>
								</li>
							);
						})}
					</ul>
					<div className="acc-imp-actions">
						<Button variant="ghost" disabled={!onRestart} onClick={onRestart}>
							{m.account_imp_restart()}
						</Button>
						<Button
							variant="primary"
							iconStart="bookmark"
							disabled={chosen.length === 0 || !onSave}
							onClick={() =>
								onSave?.(
									chosen.map((repo) => ({
										id: repo.id,
										collectionId: picks[repo.id]?.collectionId ?? "",
									})),
								)
							}
						>
							{plural(
								chosen.length,
								m.account_imp_save_n_one,
								m.account_imp_save_n_other,
							)}
						</Button>
					</div>
				</>
			)}
			<details className="acc-details">
				<summary>
					{plural(
						job.alreadyIds.length,
						m.account_imp_already_n_one,
						m.account_imp_already_n_other,
					)}
				</summary>
				{job.alreadyIds.length ? (
					<ul className="acc-plainlist">
						{job.alreadyIds.map((id) => (
							<li key={id} className="t-repo">
								{id}
							</li>
						))}
					</ul>
				) : (
					<p className="t-sm t-muted">{m.account_imp_already_none()}</p>
				)}
			</details>
			<details className="acc-details">
				<summary>
					{plural(
						skipped,
						m.account_imp_skipped_n_one,
						m.account_imp_skipped_n_other,
					)}
				</summary>
				<ul className="acc-plainlist">
					<li>
						{plural(
							job.untracked,
							m.account_imp_skip_untracked_one,
							m.account_imp_skip_untracked_other,
						)}
					</li>
					<li>
						{plural(
							job.archived,
							m.account_imp_skip_archived_one,
							m.account_imp_skip_archived_other,
						)}
					</li>
					<li>
						{plural(
							job.unavailable,
							m.account_imp_skip_unavailable_one,
							m.account_imp_skip_unavailable_other,
						)}
					</li>
				</ul>
				<p className="t-sm t-muted">{m.account_imp_skip_note()}</p>
			</details>
		</>
	);
}

function DoneStep({
	job,
	onRestart,
}: {
	job: Extract<ImportJob, { phase: "done" }>;
} & Pick<ImportHandlers, "onRestart">) {
	const first = job.perCollection[0];
	return (
		<>
			<div className="acc-done">
				<span className="acc-done__icon">
					<Icon name="check-circle" size={28} />
				</span>
				<h2 className="t-h3" id="acc-imp-h" tabIndex={-1}>
					{plural(
						job.added,
						m.account_imp_done_title_one,
						m.account_imp_done_title_other,
					)}
				</h2>
			</div>
			<ul className="acc-bullets">
				{job.perCollection.map((target) => (
					<li key={target.id}>
						{plural(
							target.count,
							(p) => m.account_imp_done_coll_one({ ...p, name: target.name }),
							(p) => m.account_imp_done_coll_other({ ...p, name: target.name }),
						)}
					</li>
				))}
				<li>
					{plural(
						job.already,
						m.account_imp_done_already_one,
						m.account_imp_done_already_other,
					)}
				</li>
				<li>
					{plural(
						job.skipped,
						m.account_imp_done_skipped_one,
						m.account_imp_done_skipped_other,
					)}
				</li>
			</ul>
			<div className="acc-cluster">
				<ButtonLink href="/saved" variant="primary" iconStart="bookmark">
					{m.account_imp_to_saved()}
				</ButtonLink>
				{first ? (
					<ButtonLink href={`/collections/${first.id}`} iconStart="folder">
						{m.account_imp_open_coll({ name: first.name })}
					</ButtonLink>
				) : null}
				<Button variant="ghost" disabled={!onRestart} onClick={onRestart}>
					{m.account_imp_again()}
				</Button>
			</div>
		</>
	);
}

/**
 * The import flow: connect, read the stars, choose repositories, done. The step on screen is the
 * `job`'s; when it changes, focus moves to the new step's heading so a keyboard user lands where
 * the content is. Reading and saving are the caller's.
 */
export function ImportStarsPage({
	view,
	job,
	...handlers
}: {
	view: ImportStarsView;
	job: ImportJob;
} & ImportHandlers) {
	const root = useRef<HTMLDivElement>(null);
	const previous = useRef(job.phase);
	useEffect(() => {
		if (previous.current === job.phase) return;
		previous.current = job.phase;
		root.current
			?.querySelector<HTMLElement>("#acc-imp-h")
			?.focus({ preventScroll: true });
	}, [job.phase]);
	return (
		<AccountPage
			nav={false}
			width="narrow"
			title={m.common_route_import_stars()}
			lead={m.account_imp_lead()}
			breadcrumbs={[
				{ label: m.common_route_saved(), href: "/saved" },
				{ label: m.common_route_import_stars() },
			]}
		>
			<div ref={root} className="acc-stack acc-import acc-gap-5">
				<Steps phase={job.phase} />
				<Card
					as="section"
					pad
					className="acc-import__card"
					aria-labelledby="acc-imp-h"
				>
					{job.phase === "connect" ? (
						<ConnectStep view={view} onStart={handlers.onStart} />
					) : job.phase === "running" ? (
						<RunningStep job={job} onCancel={handlers.onCancel} />
					) : job.phase === "error" ? (
						<ErrorStep
							job={job}
							onRetry={handlers.onRetry}
							onRestart={handlers.onRestart}
						/>
					) : job.phase === "review" ? (
						<ReviewStep
							job={job}
							collections={view.collections}
							onSave={handlers.onSave}
							onRestart={handlers.onRestart}
						/>
					) : (
						<DoneStep job={job} onRestart={handlers.onRestart} />
					)}
				</Card>
			</div>
		</AccountPage>
	);
}
