import type { ReactNode } from "react";
import { useToast } from "#/components/ui/feedback/toast";
import { ConfirmProvider, useConfirm } from "#/components/ui/overlays/confirm";
import { m } from "#/i18n/paraglide/messages.js";

/**
 * Asks before a collection is deleted and, once confirmed, hands over to the caller and says so.
 * Returns whether it was deleted.
 */
export function useDeleteCollection(onDelete?: (id: string) => void) {
	const confirm = useConfirm();
	const toast = useToast();
	return async (collection: { id: string; name: string }): Promise<boolean> => {
		if (!onDelete) return false;
		const accepted = await confirm({
			title: m.account_coll_delete_title({ name: collection.name }),
			message: m.account_coll_delete_text(),
			confirmLabel: m.account_coll_delete_action(),
			tone: "danger",
		});
		if (!accepted) return false;
		onDelete(collection.id);
		toast(m.account_coll_deleted({ name: collection.name }));
		return true;
	};
}

/** The app's shared providers carry no confirm dialog, so the screens that ask bring their own. */
export function WithConfirm({ children }: { children: ReactNode }) {
	return <ConfirmProvider>{children}</ConfirmProvider>;
}
