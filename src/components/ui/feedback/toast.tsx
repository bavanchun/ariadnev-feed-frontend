import { Toast } from "@base-ui/react/toast";
import * as motion from "motion/react-m";
import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useLayoutEffect,
	useMemo,
	useRef,
} from "react";
import { Icon } from "#/components/icon/icon";
import type { IconName } from "#/components/icon/icon-names";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { buttonVariants } from "../actions/button-variants";
import { iconActionClass } from "../overlays/icon-action";
import { useLayerContainer } from "../overlays/layer-host";
import "./feedback.css";

export type ToastTone = "neutral" | "pos" | "neg" | "warn" | "info";

export type ToastOptions = {
	tone?: ToastTone;
	/** A button on the toast, such as Undo. Running it dismisses the toast. */
	action?: { label: string; run: () => void };
	/** Milliseconds before it leaves; 0 keeps it until dismissed. */
	duration?: number;
};

type ToastData = { tone: ToastTone };
export type ShowToast = (message: ReactNode, options?: ToastOptions) => string;

const toneIcon: Record<ToastTone, IconName> = {
	neutral: "info",
	pos: "check-circle",
	neg: "alert-circle",
	warn: "alert-triangle",
	info: "info",
};

const plainDuration = 4200;
const actionDuration = 6500;
/** How many toasts show at once; the oldest leave first. */
const visibleLimit = 4;

const ToastContext = createContext<ShowToast | null>(null);

/** Shows a toast. Errors (`neg`) are announced at once, the rest politely. */
export function useToast(): ShowToast {
	const show = useContext(ToastContext);
	if (!show) {
		throw new Error("useToast needs an <OverlayProvider> above it.");
	}
	return show;
}

/**
 * The places the stack may take while a dialog is open, best first: the normal corner, the top,
 * the left, the top left, and the top narrowed so the dialog's close button stays free.
 */
const places = [
	[],
	["toast-stack--top"],
	["toast-stack--start"],
	["toast-stack--top", "toast-stack--start"],
	["toast-stack--top", "toast-stack--narrow"],
] as const;

const controlSelector =
	'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';

function overlap(a: DOMRect, b: DOMRect) {
	return (
		Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
		Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
	);
}

/** With a dialog open, picks the place that covers none of its controls, then the least of it. */
function placeStack(stack: HTMLElement, modal: HTMLElement | undefined) {
	for (const name of places.flat()) stack.classList.remove(name);
	if (!modal || !stack.querySelector(".toast")) return;
	const panel = modal.querySelector<HTMLElement>(
		"[data-dialog-panel], [data-sheet-panel]",
	);
	const bounds = (panel ?? modal).getBoundingClientRect();
	const controls = [
		...(panel ?? modal).querySelectorAll<HTMLElement>(controlSelector),
	]
		.filter((control) => !stack.contains(control))
		.map((control) => control.getBoundingClientRect())
		.filter((rect) => rect.width > 0 && rect.height > 0);
	let best = {
		place: places[0] as readonly string[],
		hits: Number.POSITIVE_INFINITY,
		area: 0,
	};
	for (const place of places) {
		stack.classList.add(...place);
		const box = stack.getBoundingClientRect();
		const hits = controls.reduce((sum, rect) => sum + overlap(box, rect), 0);
		const area = overlap(box, bounds);
		stack.classList.remove(...place);
		if (hits < best.hits || (hits === best.hits && area < best.area)) {
			best = { place, hits, area };
		}
		if (!hits && !area) break;
	}
	stack.classList.add(...best.place);
}

function ToastStack() {
	const { toasts, close } = Toast.useToastManager<ToastData>();
	const container = useLayerContainer();
	const stack = useRef<HTMLDivElement | null>(null);

	// Re-placed whenever a toast comes or goes or the hosting dialog changes.
	// biome-ignore lint/correctness/useExhaustiveDependencies: toasts.length is the trigger
	useLayoutEffect(() => {
		if (stack.current) placeStack(stack.current, container);
	}, [container, toasts.length]);

	return (
		<Toast.Portal container={container}>
			<Toast.Viewport
				ref={stack}
				className="toast-stack"
				aria-label={m.ui_overlays_toasts()}
			>
				{toasts
					.filter((toast) => !toast.limited)
					.map((toast) => {
						const tone = toast.data?.tone ?? "neutral";
						return (
							<motion.div
								key={toast.id}
								layout="position"
								className="toast-slot"
							>
								<Toast.Root
									toast={toast}
									swipeDirection={["right", "down"]}
									className={cn("toast", `toast--${tone}`)}
								>
									<span className="toast__icon">
										<Icon name={toneIcon[tone]} size={18} />
									</span>
									<Toast.Description className="toast__msg" render={<div />} />
									{toast.actionProps ? (
										<Toast.Action
											className={cn(
												buttonVariants({ variant: "ghost", size: "sm" }),
												"toast__action",
											)}
										/>
									) : null}
									<Toast.Close
										className={iconActionClass()}
										aria-label={m.ui_overlays_dismiss()}
										onClick={() => close(toast.id)}
									>
										<Icon name="x" size={14} />
									</Toast.Close>
								</Toast.Root>
							</motion.div>
						);
					})}
			</Toast.Viewport>
		</Toast.Portal>
	);
}

function ToastBridge({ children }: { children: ReactNode }) {
	const manager = Toast.useToastManager<ToastData>();
	const { add, close } = manager;
	const show = useCallback<ShowToast>(
		(message, options) => {
			const tone = options?.tone ?? "neutral";
			const action = options?.action;
			const id = crypto.randomUUID();
			return add({
				id,
				description: message,
				data: { tone },
				priority: tone === "neg" ? "high" : "low",
				timeout: options?.duration ?? (action ? actionDuration : plainDuration),
				actionProps: action
					? {
							children: action.label,
							onClick: () => {
								close(id);
								action.run();
							},
						}
					: undefined,
			});
		},
		[add, close],
	);
	const value = useMemo(() => show, [show]);
	return (
		<ToastContext.Provider value={value}>
			{children}
			<ToastStack />
		</ToastContext.Provider>
	);
}

/**
 * Hosts the toasts. They stack from the bottom corner, leave after a few seconds (longer with an
 * action), pause while hovered or focused, and can be swiped away. While a dialog or sheet is
 * open the stack is mounted inside it, so it stays clickable and announced.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
	return (
		<Toast.Provider limit={visibleLimit} timeout={plainDuration}>
			<ToastBridge>{children}</ToastBridge>
		</Toast.Provider>
	);
}
