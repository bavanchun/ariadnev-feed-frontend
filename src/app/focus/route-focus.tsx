import { useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { m } from "#/i18n/paraglide/messages.js";
import { duration } from "#/lib/motion";
import { clearMorphs } from "../transitions/morph";

const mainId = "av-main";

/** True while focus sits nowhere in particular: on the page, the main region or a heading in it. */
function focusUnclaimed(start: Element | null): boolean {
	const active = document.activeElement;
	const main = document.getElementById(mainId);
	return (
		!active ||
		active === document.body ||
		active === document.documentElement ||
		!active.isConnected ||
		active === start ||
		active === main ||
		(main?.contains(active) ?? false)
	);
}

function focusElement(element: HTMLElement): void {
	if (!element.hasAttribute("tabindex")) element.setAttribute("tabindex", "-1");
	element.focus({ preventScroll: true });
}

/**
 * Moves focus to the new page's `h1` once, unless the visitor moved focus somewhere else while
 * the page was loading. Screens that show a skeleton first add their `h1` later, so the main
 * region is watched for two seconds for it to arrive.
 */
function focusHeading(start: Element | null): () => void {
	const main = document.getElementById(mainId);
	if (!main) return () => {};
	const find = () => main.querySelector<HTMLElement>("h1");
	const heading = find();
	if (heading) {
		if (focusUnclaimed(start)) focusElement(heading);
		return () => {};
	}
	if (focusUnclaimed(start)) focusElement(main);
	const observer = new MutationObserver(() => {
		const found = find();
		if (!found) return;
		observer.disconnect();
		clearTimeout(timer);
		if (focusUnclaimed(start) || document.activeElement === main) {
			focusElement(found);
		}
	});
	observer.observe(main, { childList: true, subtree: true });
	const timer = setTimeout(() => observer.disconnect(), 2000);
	return () => {
		observer.disconnect();
		clearTimeout(timer);
	};
}

/**
 * After every client navigation to another path: focus moves to the new page's heading, a
 * polite live region says where the visitor is, and the names set for a shared-element morph
 * are cleared. Renders the live region. It does nothing on the first load, which keeps the
 * browser's own focus start.
 */
export function RouteFocus() {
	const router = useRouter();
	const [announcement, setAnnouncement] = useState("");

	useEffect(() => {
		let start: Element | null = null;
		let stop = () => {};
		const offBefore = router.subscribe("onBeforeNavigate", (event) => {
			if (event.pathChanged) start = document.activeElement;
		});
		const offResolved = router.subscribe("onResolved", (event) => {
			if (!event.pathChanged || !event.fromLocation) return;
			stop();
			// After the commit has painted, so the new heading exists.
			requestAnimationFrame(() => {
				stop = focusHeading(start);
				const title = document.title.split(" · ")[0] ?? document.title;
				setAnnouncement(m.common_a11y_page_title({ title }));
			});
			// The morph names are only needed while the transition runs.
			setTimeout(clearMorphs, duration[3] + 120);
		});
		return () => {
			offBefore();
			offResolved();
			stop();
		};
	}, [router]);

	return (
		<div className="sr-only" role="status" aria-live="polite">
			{announcement}
		</div>
	);
}
