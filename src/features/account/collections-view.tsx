import { useState } from "react";
import { AppLink } from "#/app/app-link";
import { useNow } from "#/app/clock";
import { Button, IconButton } from "#/components/ui/actions";
import { Badge } from "#/components/ui/display/badge";
import { Card } from "#/components/ui/display/card";
import { Delta } from "#/components/ui/display/delta";
import { Menu, type MenuEntry } from "#/components/ui/overlays/menu";
import { EmptyState } from "#/components/ui/states/empty-state";
import { ButtonLink } from "#/features/landing/button-link";
import { m } from "#/i18n/paraglide/messages.js";
import { number, relative } from "#/lib/format";
import { AccountPage } from "./account-page";
import { useDeleteCollection, WithConfirm } from "./collection-delete";
import { CollectionDialog, type CollectionDraft } from "./collection-dialog";
import type { CollectionSummary, CollectionsView } from "./model";
import { plural } from "./plural";

/** The write handlers of the collections screen; an absent handler leaves its control disabled. */
export type CollectionsHandlers = {
	onCreate?: (draft: CollectionDraft) => void;
	onEdit?: (id: string, draft: CollectionDraft) => void;
	onShare?: (id: string) => void;
	onDelete?: (id: string) => void;
};

function CollectionCard({
	collection,
	now,
	handlers,
	onEdit,
	onDelete,
}: {
	collection: CollectionSummary;
	now: Date;
	handlers: CollectionsHandlers;
	onEdit: (collection: CollectionSummary) => void;
	onDelete: (collection: CollectionSummary) => void;
}) {
	const { preview, repoCount } = collection;
	const items: MenuEntry[] = [
		{
			label: m.account_coll_open(),
			icon: "arrow-up-right",
			href: `/collections/${collection.id}`,
		},
		{
			label: m.account_coll_edit(),
			icon: "edit",
			disabled: !handlers.onEdit,
			onSelect: () => onEdit(collection),
		},
		{
			label: m.account_coll_share(),
			icon: "share",
			disabled: !handlers.onShare,
			onSelect: () => handlers.onShare?.(collection.id),
		},
		{ kind: "separator" },
		{
			label: m.account_coll_delete(),
			icon: "trash",
			tone: "danger",
			disabled: !handlers.onDelete,
			onSelect: () => onDelete(collection),
		},
	];
	const menuLabel = m.account_coll_menu({ name: collection.name });
	return (
		<Card as="li" className="acc-coll-card" data-id={collection.id}>
			<div className="acc-coll-card__head">
				<h2 className="acc-coll-card__name">
					<AppLink href={`/collections/${collection.id}`}>
						{collection.name}
					</AppLink>
				</h2>
				<Menu
					label={menuLabel}
					items={items}
					align="end"
					trigger={
						<IconButton
							icon="more"
							size="sm"
							className="acc-touch"
							label={menuLabel}
						/>
					}
				/>
			</div>
			{collection.description ? (
				<p className="acc-clamp t-sm t-secondary">{collection.description}</p>
			) : (
				<p className="t-sm t-muted">{m.account_coll_no_desc()}</p>
			)}
			{preview.length ? (
				<ul className="acc-coll-card__repos">
					{preview.map((id) => (
						<li key={id} className="t-repo t-truncate" title={id}>
							{id}
						</li>
					))}
					{repoCount > preview.length ? (
						<li className="t-sm t-muted">
							{m.account_coll_more({ n: number(repoCount - preview.length) })}
						</li>
					) : null}
				</ul>
			) : (
				<p className="t-sm t-muted">{m.account_coll_no_repos()}</p>
			)}
			<div className="acc-coll-card__foot">
				<span className="t-sm t-secondary">
					{plural(
						repoCount,
						m.account_coll_repos_one,
						m.account_coll_repos_other,
					)}
				</span>
				{collection.weekGain === null ? null : (
					<span className="acc-coll-card__week">
						<span className="t-caption">{m.account_coll_week()}</span>
						<Delta value={collection.weekGain} />
					</span>
				)}
				{collection.visibility === "public" ? (
					<Badge tone="info" icon="globe">
						{m.account_coll_public()}
					</Badge>
				) : (
					<Badge icon="lock">{m.account_coll_private()}</Badge>
				)}
				<span
					className="t-caption acc-coll-card__time"
					suppressHydrationWarning
				>
					{m.account_coll_updated2({
						when: relative(collection.updatedAt, { now }),
					})}
				</span>
			</div>
		</Card>
	);
}

/**
 * The collections screen: a grid of the member's collections with their counts, a menu on each,
 * and the dialog that creates or renames one. Writing is the caller's; without a handler the
 * control stays, disabled.
 */
function CollectionsScreenBody({
	view,
	...handlers
}: {
	view: CollectionsView;
} & CollectionsHandlers) {
	const now = useNow();
	const deleteCollection = useDeleteCollection(handlers.onDelete);
	const [dialog, setDialog] = useState<
		{ id: string; name: string; description: string } | "new" | null
	>(null);
	const { collections } = view;
	const editing =
		typeof dialog === "object" && dialog !== null ? dialog : undefined;
	return (
		<AccountPage
			nav={false}
			title={m.common_route_collections()}
			lead={
				collections.length
					? m.account_coll_lead({
							n: plural(
								collections.length,
								m.account_coll_count_one,
								m.account_coll_count_other,
							),
							r: plural(
								view.repoTotal,
								m.account_coll_repos_one,
								m.account_coll_repos_other,
							),
						})
					: m.account_coll_lead_empty()
			}
			actions={
				<>
					<ButtonLink href="/import-stars" iconStart="github">
						{m.account_saved_import()}
					</ButtonLink>
					<Button
						variant="primary"
						iconStart="plus"
						onClick={() => setDialog("new")}
					>
						{m.account_coll_new()}
					</Button>
				</>
			}
		>
			{collections.length ? (
				<ul className="acc-coll-grid">
					{collections.map((collection) => (
						<CollectionCard
							key={collection.id}
							collection={collection}
							now={now}
							handlers={handlers}
							onDelete={deleteCollection}
							onEdit={(target) =>
								setDialog({
									id: target.id,
									name: target.name,
									description: target.description,
								})
							}
						/>
					))}
				</ul>
			) : (
				<Card>
					<EmptyState
						icon="folder"
						headingLevel="h2"
						title={m.account_coll_empty_title()}
						text={m.account_coll_empty_text()}
						actions={
							<>
								<Button
									variant="primary"
									iconStart="plus"
									onClick={() => setDialog("new")}
								>
									{m.account_coll_new()}
								</Button>
								<ButtonLink href="/saved" variant="ghost">
									{m.account_coll_from_saved()}
								</ButtonLink>
							</>
						}
					/>
				</Card>
			)}
			<CollectionDialog
				open={dialog !== null}
				onOpenChange={(open) => {
					if (!open) setDialog(null);
				}}
				editing={editing}
				takenNames={collections.map((collection) => collection.name)}
				onSubmit={
					dialog === "new"
						? handlers.onCreate &&
							((draft) => {
								handlers.onCreate?.(draft);
								setDialog(null);
							})
						: editing && handlers.onEdit
							? (draft) => {
									handlers.onEdit?.(editing.id, draft);
									setDialog(null);
								}
							: undefined
				}
			/>
		</AccountPage>
	);
}

export function CollectionsPage(
	props: Parameters<typeof CollectionsScreenBody>[0],
) {
	return (
		<WithConfirm>
			<CollectionsScreenBody {...props} />
		</WithConfirm>
	);
}
