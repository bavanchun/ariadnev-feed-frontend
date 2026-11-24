import { useState } from "react";
import { useNow } from "#/app/clock";
import { Button, IconButton } from "#/components/ui/actions";
import { Badge } from "#/components/ui/display/badge";
import { Card } from "#/components/ui/display/card";
import { Menu } from "#/components/ui/overlays/menu";
import { EmptyState } from "#/components/ui/states/empty-state";
import { ButtonLink } from "#/features/landing/button-link";
import { m } from "#/i18n/paraglide/messages.js";
import { relative } from "#/lib/format";
import { AccountPage } from "./account-page";
import { useDeleteCollection, WithConfirm } from "./collection-delete";
import { CollectionDialog, type CollectionDraft } from "./collection-dialog";
import { AddReposDialog, ShareDialog } from "./collection-dialogs";
import { CollectionGrowth } from "./collection-growth";
import { CollectionOrder } from "./collection-order";
import type { CollectionView } from "./model";
import { plural } from "./plural";

/** The write handlers of one collection; an absent handler leaves its control disabled. */
export type CollectionHandlers = {
	onEdit?: (draft: CollectionDraft) => void;
	onDelete?: (id: string) => void;
	onShareToggle?: (on: boolean) => void;
	onShareRotate?: () => void;
	onAddRepos?: (ids: string[]) => void;
	onReorder?: (ids: string[]) => void;
	onRemoveRepo?: (id: string, index: number) => void;
	onUndoRemoveRepo?: (id: string, index: number) => void;
};

type Dialog = "share" | "edit" | "add" | null;

function CollectionBody({
	view,
	...handlers
}: { view: CollectionView } & CollectionHandlers) {
	const now = useNow();
	const [dialog, setDialog] = useState<Dialog>(null);
	const deleteCollection = useDeleteCollection(handlers.onDelete);
	const { collection, candidates } = view;
	const sharing = collection.shareUrl !== null;
	const menuLabel = m.account_coll_menu({ name: collection.name });
	const close = (open: boolean) => {
		if (!open) setDialog(null);
	};
	return (
		<AccountPage
			nav={false}
			className="acc-page--coll"
			title={collection.name}
			lead={collection.description || m.account_coll_no_desc()}
			leadClassName={collection.description ? "acc-break" : "t-muted"}
			breadcrumbs={[
				{ label: m.common_route_collections(), href: "/collections" },
				{ label: collection.name },
			]}
			meta={
				<div className="acc-cluster acc-coll__meta">
					<span className="t-sm t-secondary">
						{plural(
							collection.repos.length,
							m.account_coll_repos_one,
							m.account_coll_repos_other,
						)}
					</span>
					{collection.visibility === "public" ? (
						<Badge tone="info" icon="globe">
							{m.account_coll_public()}
						</Badge>
					) : (
						<Badge icon="lock">{m.account_coll_private()}</Badge>
					)}
					<span className="t-sm t-muted" suppressHydrationWarning>
						{m.account_coll_updated2({
							when: relative(collection.updatedAt, { now }),
						})}
					</span>
				</div>
			}
			actions={
				<>
					<Button
						iconStart={sharing ? "globe" : "share"}
						onClick={() => setDialog("share")}
					>
						{sharing ? m.account_coll_sharing() : m.account_coll_share()}
					</Button>
					<Button iconStart="edit" onClick={() => setDialog("edit")}>
						{m.account_coll_edit()}
					</Button>
					<Menu
						label={menuLabel}
						align="end"
						items={[
							{
								label: m.account_coll_add_repos(),
								icon: "plus",
								disabled: !handlers.onAddRepos,
								onSelect: () => setDialog("add"),
							},
							{ kind: "separator" },
							{
								label: m.account_coll_delete(),
								icon: "trash",
								tone: "danger",
								disabled: !handlers.onDelete,
								onSelect: () => deleteCollection(collection),
							},
						]}
						trigger={
							<IconButton
								icon="more"
								variant="secondary"
								className="acc-touch"
								label={menuLabel}
							/>
						}
					/>
				</>
			}
		>
			<div className="acc-stack acc-coll">
				{collection.repos.length ? (
					<>
						<CollectionGrowth name={collection.name} repos={collection.repos} />
						<CollectionOrder
							name={collection.name}
							repos={collection.repos}
							onReorder={handlers.onReorder}
							onRemove={handlers.onRemoveRepo}
							onUndoRemove={handlers.onUndoRemoveRepo}
							onAdd={handlers.onAddRepos ? () => setDialog("add") : undefined}
						/>
					</>
				) : (
					<Card>
						<EmptyState
							icon="folder"
							headingLevel="h2"
							title={m.account_coll_empty_one_title()}
							text={m.account_coll_empty_one_text()}
							actions={
								<>
									<Button
										variant="primary"
										iconStart="plus"
										disabled={!handlers.onAddRepos}
										onClick={() => setDialog("add")}
									>
										{m.account_coll_add_repos()}
									</Button>
									<ButtonLink href="/saved" variant="ghost">
										{m.account_coll_from_saved()}
									</ButtonLink>
								</>
							}
						/>
					</Card>
				)}
			</div>
			<ShareDialog
				open={dialog === "share"}
				onOpenChange={close}
				shareUrl={collection.shareUrl}
				onToggle={handlers.onShareToggle}
				onRotate={handlers.onShareRotate}
			/>
			<CollectionDialog
				open={dialog === "edit"}
				onOpenChange={close}
				editing={{
					id: collection.id,
					name: collection.name,
					description: collection.description,
				}}
				takenNames={view.otherNames}
				onSubmit={
					handlers.onEdit &&
					((draft) => {
						handlers.onEdit?.(draft);
						setDialog(null);
					})
				}
			/>
			<AddReposDialog
				open={dialog === "add"}
				onOpenChange={close}
				name={collection.name}
				candidates={candidates}
				onAdd={
					handlers.onAddRepos &&
					((ids) => {
						handlers.onAddRepos?.(ids);
						setDialog(null);
					})
				}
			/>
		</AccountPage>
	);
}

/**
 * One collection: its facts, the growth of its repositories together, and the repositories in the
 * member's order with the dialogs to share, rename and add to it. Writing is the caller's;
 * without a handler the control stays, disabled.
 */
export function CollectionPage(
	props: { view: CollectionView } & CollectionHandlers,
) {
	return (
		<WithConfirm>
			<CollectionBody {...props} />
		</WithConfirm>
	);
}
