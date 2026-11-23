import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "#/components/icon/icon";
import { m } from "#/i18n/paraglide/messages.js";
import { iconActionClass } from "../overlays/icon-action";
import { useLayerHost } from "../overlays/layer-host";
import "./feedback.css";
import { useToast } from "./toast";

/** How long the check stays on a copy button before the copy icon returns. */
const confirmMs = 1600;

/** Selects the element's text; true only when a non-empty selection really sits on it. */
function selectText(element: HTMLElement | null): boolean {
	if (!element?.isConnected) return false;
	if (
		element instanceof HTMLInputElement ||
		element instanceof HTMLTextAreaElement
	) {
		element.focus({ preventScroll: true });
		element.select();
		return (
			document.activeElement === element &&
			(element.selectionEnd ?? 0) - (element.selectionStart ?? 0) > 0
		);
	}
	const range = document.createRange();
	range.selectNodeContents(element);
	const selection = window.getSelection();
	selection?.removeAllRanges();
	selection?.addRange(range);
	return (
		!!selection &&
		selection.rangeCount > 0 &&
		element.contains(selection.anchorNode) &&
		selection.toString().trim().length > 0
	);
}

/** A visible element that shows exactly this text, so a failed copy can select it. */
function findSource(text: string, scope: ParentNode): HTMLElement | null {
	const wanted = text.trim();
	if (!wanted) return null;
	const usable = (element: HTMLElement) =>
		element.getClientRects().length > 0 &&
		!element.closest("[inert], .toast-stack");
	for (const field of scope.querySelectorAll<
		HTMLInputElement | HTMLTextAreaElement
	>("input, textarea")) {
		if (field.value === wanted && usable(field)) return field;
	}
	let best: HTMLElement | null = null;
	for (const element of scope.querySelectorAll<HTMLElement>(
		"code, pre, kbd, samp, span, div, p, td, output",
	)) {
		if (element.textContent?.trim() === wanted && usable(element)) {
			if (!best || best.contains(element)) best = element;
		}
	}
	return best;
}

/** The text shown in a toast when nothing on the page shows it: selected, ready to copy by hand. */
function ManualCopy({ text }: { text: string }) {
	const code = useRef<HTMLElement | null>(null);
	const [selected, setSelected] = useState(false);
	useEffect(() => setSelected(selectText(code.current)), []);
	return (
		<span className="toast__copy">
			<span>
				{selected
					? m.ui_overlays_copy_failed()
					: m.ui_overlays_copy_failed_manual()}
			</span>
			<code className="toast__code" ref={code}>
				{text}
			</code>
		</span>
	);
}

/**
 * Writes text to the clipboard and tells the person. The promise resolves true only when the
 * clipboard accepted the text, with a polite success toast. When it refuses, a warning toast
 * says so and the source text is selected (the element passed in, or a visible one that shows
 * the same text); with nothing on screen to select, the toast shows the text selectable, also
 * inside an open dialog.
 */
export function useCopy() {
	const toast = useToast();
	const host = useLayerHost();
	return useCallback(
		async (text: string, source?: HTMLElement | null): Promise<boolean> => {
			try {
				await navigator.clipboard.writeText(text);
				toast(m.ui_overlays_copied(), { tone: "pos" });
				return true;
			} catch {
				const target = source?.isConnected
					? source
					: findSource(
							text,
							host.top ?? document.querySelector("main") ?? document.body,
						);
				if (selectText(target)) {
					toast(m.ui_overlays_copy_failed(), { tone: "warn", duration: 8000 });
				} else {
					toast(<ManualCopy text={text} />, { tone: "warn", duration: 12000 });
				}
				return false;
			}
		},
		[toast, host],
	);
}

/**
 * An icon button that copies `text`. On success the copy icon swaps to a check with a small
 * spring and returns after 1.6 s; the toast the copy shows says the same in words.
 */
export function CopyButton({
	text,
	source,
	label,
	className,
}: {
	text: string;
	/** The element that shows the text, selected when the clipboard refuses. */
	source?: React.RefObject<HTMLElement | null>;
	/** The accessible name; defaults to "Copy". */
	label?: string;
	className?: string;
}) {
	const copy = useCopy();
	const [done, setDone] = useState(false);
	const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
	useEffect(() => () => clearTimeout(timer.current), []);
	return (
		<button
			type="button"
			className={iconActionClass(className)}
			aria-label={label ?? m.ui_overlays_copy()}
			onClick={async () => {
				if (await copy(text, source?.current)) {
					setDone(true);
					clearTimeout(timer.current);
					timer.current = setTimeout(() => setDone(false), confirmMs);
				}
			}}
		>
			{done ? (
				<span className="copy-check">
					<Icon name="check" size={14} />
				</span>
			) : (
				<Icon name="copy" size={14} />
			)}
		</button>
	);
}
