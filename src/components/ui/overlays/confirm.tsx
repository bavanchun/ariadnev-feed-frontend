import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useMemo,
	useRef,
	useState,
} from "react";
import { m } from "#/i18n/paraglide/messages.js";
import { buttonVariants } from "../actions/button-variants";
import { Dialog, DialogClose } from "./dialog";
import { useFocusReturn } from "./focus-return";

export type ConfirmOptions = {
	title: ReactNode;
	message: ReactNode;
	confirmLabel?: string;
	cancelLabel?: string;
	/** `danger` makes the confirm button the danger style and puts focus on Cancel. */
	tone?: "danger";
};

type Confirm = (options: ConfirmOptions) => Promise<boolean>;
const ConfirmContext = createContext<Confirm | null>(null);

/** Asks a yes/no question in a small dialog; resolves true only when the person confirms. */
export function useConfirm(): Confirm {
	const confirm = useContext(ConfirmContext);
	if (!confirm) {
		throw new Error("useConfirm needs an <OverlayProvider> above it.");
	}
	return confirm;
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
	const [request, setRequest] = useState<ConfirmOptions | null>(null);
	const [open, setOpen] = useState(false);
	const resolver = useRef<((value: boolean) => void) | null>(null);
	const focusReturn = useFocusReturn();
	const cancelRef = useRef<HTMLButtonElement | null>(null);
	const confirmRef = useRef<HTMLButtonElement | null>(null);

	const confirm = useCallback<Confirm>(
		(options) => {
			// Focus returns to whatever asked, captured before the dialog takes it.
			focusReturn.capture();
			resolver.current?.(false);
			setRequest(options);
			setOpen(true);
			return new Promise<boolean>((resolve) => {
				resolver.current = resolve;
			});
		},
		[focusReturn.capture],
	);

	const settle = (value: boolean) => {
		resolver.current?.(value);
		resolver.current = null;
		setOpen(false);
	};

	const danger = request?.tone === "danger";
	const value = useMemo(() => confirm, [confirm]);

	return (
		<ConfirmContext.Provider value={value}>
			{children}
			<Dialog
				open={open}
				onOpenChange={(next) => {
					if (!next) settle(false);
				}}
				size="sm"
				title={request?.title}
				focusReturn={focusReturn}
				initialFocus={danger ? cancelRef : confirmRef}
				actions={
					<>
						<DialogClose
							ref={cancelRef}
							className={buttonVariants({ variant: "secondary" })}
						>
							{request?.cancelLabel ?? m.ui_overlays_cancel()}
						</DialogClose>
						<button
							ref={confirmRef}
							type="button"
							className={buttonVariants({
								variant: danger ? "danger" : "primary",
							})}
							onClick={() => settle(true)}
						>
							{request?.confirmLabel ?? m.ui_overlays_confirm()}
						</button>
					</>
				}
			>
				<p className="dialog__description">{request?.message}</p>
			</Dialog>
		</ConfirmContext.Provider>
	);
}
