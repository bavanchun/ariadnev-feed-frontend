import { Drawer } from "@base-ui/react/drawer";
import type { ReactElement, ReactNode } from "react";
import { Icon } from "#/components/icon/icon";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { useFocusReturn } from "./focus-return";
import { iconActionClass } from "./icon-action";
import { useModalRef } from "./layer-host";
import "./layers.css";
import { useMediaQuery } from "./use-media-query";

export type SheetProps = {
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
	title: ReactNode;
	description?: ReactNode;
	children?: ReactNode;
	actions?: ReactNode;
	/** When false the sheet stays at the bottom edge on wide screens too. */
	side?: boolean;
	dismissible?: boolean;
	trigger?: ReactElement;
	className?: string;
};

/**
 * A sheet on Base UI's drawer: it rises from the bottom edge below 768 px and, unless `side` is
 * false, slides in from the right edge from 768 px up. It follows the finger while swiped and
 * leaves when the swipe passes the drawer's threshold.
 */
export function Sheet({
	open,
	defaultOpen,
	onOpenChange,
	title,
	description,
	children,
	actions,
	side = true,
	dismissible = true,
	trigger,
	className,
}: SheetProps) {
	const { capture, finalFocus } = useFocusReturn();
	const modalRef = useModalRef();
	const wide = useMediaQuery("(min-width: 768px)");

	return (
		<Drawer.Root
			open={open}
			defaultOpen={defaultOpen}
			swipeDirection={side && wide ? "right" : "down"}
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
			{trigger ? <Drawer.Trigger render={trigger} /> : null}
			<Drawer.Portal>
				<Drawer.Backdrop className="dialog-backdrop" />
				<Drawer.Viewport
					ref={modalRef}
					className={cn("sheet-viewport", !side && "sheet-viewport--bottom")}
				>
					<Drawer.Popup
						className={cn(
							"sheet-popup layer-glass",
							!side && "sheet-popup--bottom",
							className,
						)}
						data-sheet-panel=""
						finalFocus={finalFocus}
					>
						<div className="dialog__header">
							<Drawer.Title className="dialog__title">{title}</Drawer.Title>
							{dismissible ? (
								<Drawer.Close
									className={iconActionClass("dialog__close")}
									aria-label={m.ui_overlays_close()}
								>
									<Icon name="x" size={14} />
								</Drawer.Close>
							) : null}
						</div>
						<div className="dialog__body">
							{description ? (
								<Drawer.Description
									render={<p className="dialog__description" />}
								>
									{description}
								</Drawer.Description>
							) : null}
							{children}
						</div>
						{actions ? <div className="dialog__footer">{actions}</div> : null}
					</Drawer.Popup>
				</Drawer.Viewport>
			</Drawer.Portal>
		</Drawer.Root>
	);
}

export const SheetClose = Drawer.Close;
