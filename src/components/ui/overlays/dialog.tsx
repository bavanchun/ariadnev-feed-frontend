import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { type ReactElement, type ReactNode, useCallback, useRef } from "react";
import { Icon } from "#/components/icon/icon";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { useFocusReturn } from "./focus-return";
import { iconActionClass } from "./icon-action";
import { useModalRef } from "./layer-host";
import "./layers.css";

export type DialogSize = "sm" | "md" | "lg" | "xl";

export type DialogProps = {
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
	size?: DialogSize;
	title: ReactNode;
	description?: ReactNode;
	/** The body under the title. */
	children?: ReactNode;
	/** The buttons of the footer; omit for a dialog without actions. */
	actions?: ReactNode;
	/** When false, Escape, a click outside and the close button do nothing. */
	dismissible?: boolean;
	/** The element that opens the dialog, rendered by Base UI as the trigger. */
	trigger?: ReactElement;
	/** Overrides the element that gets focus on open (a ref to the safe choice of a confirmation). */
	initialFocus?: React.RefObject<HTMLElement | null>;
	/** Set by callers that open the dialog without a trigger, such as `useConfirm`. */
	focusReturn?: ReturnType<typeof useFocusReturn>;
	className?: string;
};

const sizeClass: Record<DialogSize, string | undefined> = {
	sm: "dialog--sm",
	md: undefined,
	lg: "dialog--lg",
	xl: "dialog--xl",
};

const focusableSelector =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Where focus lands when a dialog opens: the first control of the body, else the last button of
 * the footer (the primary action), as the design does. The close button is not the first stop.
 */
function openingFocus(popup: HTMLElement | null): HTMLElement | null {
	const body = popup
		?.querySelector(".dialog__body")
		?.querySelector<HTMLElement>(focusableSelector);
	if (body) return body;
	const footer = popup?.querySelectorAll<HTMLElement>(
		".dialog__footer button:not([disabled])",
	);
	return footer?.length ? (footer[footer.length - 1] ?? null) : null;
}

/**
 * A modal dialog on a glass panel. The panel fades in and scales from 0.98 over the dialog
 * duration and leaves faster; Escape, a click on the backdrop and the close button dismiss it
 * unless `dismissible` is false. Focus is trapped while it is open and returns to the trigger,
 * or to the screen heading when the trigger is gone.
 */
export function Dialog({
	open,
	defaultOpen,
	onOpenChange,
	size = "md",
	title,
	description,
	children,
	actions,
	dismissible = true,
	trigger,
	initialFocus,
	focusReturn,
	className,
}: DialogProps) {
	const own = useFocusReturn();
	const { capture, finalFocus } = focusReturn ?? own;
	const modalRef = useModalRef();
	const popupElement = useRef<HTMLElement | null>(null);
	// Stable, so React does not re-register the modal on every render.
	const popupRef = useCallback(
		(element: HTMLElement | null) => {
			popupElement.current = element;
			const unregister = modalRef(element);
			return () => {
				popupElement.current = null;
				unregister?.();
			};
		},
		[modalRef],
	);

	return (
		<BaseDialog.Root
			open={open}
			defaultOpen={defaultOpen}
			disablePointerDismissal={!dismissible}
			onOpenChange={(next, details) => {
				if (!dismissible && !next && details.reason !== "close-press") {
					details.cancel();
					return;
				}
				if (next) capture(details.trigger);
				onOpenChange?.(next);
			}}
		>
			{trigger ? <BaseDialog.Trigger render={trigger} /> : null}
			<BaseDialog.Portal>
				<BaseDialog.Backdrop className="dialog-backdrop" />
				<BaseDialog.Popup
					ref={popupRef}
					className="dialog-popup"
					initialFocus={
						initialFocus ?? (() => openingFocus(popupElement.current) ?? true)
					}
					finalFocus={finalFocus}
				>
					<div
						className={cn("dialog layer-glass", sizeClass[size], className)}
						data-dialog-panel=""
					>
						<div className="dialog__header">
							<BaseDialog.Title className="dialog__title">
								{title}
							</BaseDialog.Title>
							{dismissible ? (
								<BaseDialog.Close
									className={iconActionClass("dialog__close")}
									aria-label={m.ui_overlays_close()}
								>
									<Icon name="x" size={14} />
								</BaseDialog.Close>
							) : null}
						</div>
						<div className="dialog__body">
							{description ? (
								<BaseDialog.Description
									render={<p className="dialog__description" />}
								>
									{description}
								</BaseDialog.Description>
							) : null}
							{children}
						</div>
						{actions ? <div className="dialog__footer">{actions}</div> : null}
					</div>
				</BaseDialog.Popup>
			</BaseDialog.Portal>
		</BaseDialog.Root>
	);
}

export const DialogClose = BaseDialog.Close;
