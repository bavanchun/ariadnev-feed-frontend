import { Icon } from "#/components/icon/icon";
import { Button } from "#/components/ui/actions";
import { List, ListRow } from "#/components/ui/display/list";
import { Dialog } from "#/components/ui/overlays/dialog";
import { m } from "#/i18n/paraglide/messages.js";
import type { CollectionChoice } from "./model";
import { plural } from "./plural";

/**
 * Asks which collection to put repositories into: each collection, marked when it already holds
 * all of them, and a row that starts a new collection. Choosing writes through the caller.
 */
export function CollectionPicker({
	ids,
	collections,
	onOpenChange,
	onPick,
	onNew,
}: {
	/** The repositories being added; the dialog is open while there are some. */
	ids: string[];
	collections: CollectionChoice[];
	onOpenChange: (open: boolean) => void;
	onPick?: (collection: CollectionChoice) => void;
	onNew?: () => void;
}) {
	return (
		<Dialog
			open={ids.length > 0}
			onOpenChange={onOpenChange}
			size="sm"
			className="acc-dlg"
			title={plural(
				ids.length,
				m.account_pick_heading_one,
				m.account_pick_heading_other,
			)}
			actions={
				<Button onClick={() => onOpenChange(false)}>
					{m.ui_overlays_cancel()}
				</Button>
			}
		>
			<List divided>
				{collections.map((collection) => {
					const inside = ids.every((id) => collection.repoIds.includes(id));
					return (
						<ListRow
							key={collection.id}
							onClick={onPick ? () => onPick(collection) : undefined}
							start={<Icon name="folder" size={16} />}
							title={collection.name}
							end={inside ? <Icon name="check" size={16} /> : undefined}
						/>
					);
				})}
				<ListRow
					onClick={onNew}
					start={<Icon name="plus" size={16} />}
					title={m.account_pick_new()}
				/>
			</List>
		</Dialog>
	);
}
