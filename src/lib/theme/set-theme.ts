import { duration } from "#/lib/motion/tokens";
import { type Theme, themeCookieString } from "./theme-cookie";

type ViewTransitionDocument = Document & {
	startViewTransition?: (update: () => void) => {
		ready: Promise<void>;
		finished: Promise<void>;
	};
};

// While this class is on <html>, base.css turns off the browser's default cross-fade so only
// the circular reveal is visible.
const revealClass = "vt-theme";

function motionIsReduced(): boolean {
	return (
		document.documentElement.dataset.motion === "reduce" ||
		window.matchMedia("(prefers-reduced-motion: reduce)").matches
	);
}

// Only the easing is read from CSS. A duration token cannot be parsed from its computed value:
// the production build rewrites 520ms as .52s, so the duration comes from the code tokens.
function readEasing(name: string): string {
	return getComputedStyle(document.documentElement)
		.getPropertyValue(name)
		.trim();
}

function applyTheme(next: Theme): void {
	document.documentElement.dataset.theme = next;
	// biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is not available in every supported browser, and this cookie is a plain preference.
	document.cookie = themeCookieString(next);
}

/**
 * Switches the theme and remembers the choice. When the browser supports view transitions
 * and motion is not reduced, the new theme is revealed as a circle growing from the element
 * that was activated; otherwise the change is instant.
 */
export function setTheme(next: Theme, origin?: Element | null): void {
	const root = document.documentElement;
	if (root.dataset.theme === next) return;

	const doc = document as ViewTransitionDocument;
	if (!doc.startViewTransition || !origin || motionIsReduced()) {
		applyTheme(next);
		return;
	}

	const box = origin.getBoundingClientRect();
	const x = box.left + box.width / 2;
	const y = box.top + box.height / 2;
	const radius = Math.hypot(
		Math.max(x, window.innerWidth - x),
		Math.max(y, window.innerHeight - y),
	);

	root.classList.add(revealClass);
	const transition = doc.startViewTransition(() => applyTheme(next));
	transition.finished
		.catch(() => {})
		.then(() => root.classList.remove(revealClass));
	transition.ready
		.then(() => {
			root.animate(
				{
					clipPath: [
						`circle(0px at ${x}px ${y}px)`,
						`circle(${radius}px at ${x}px ${y}px)`,
					],
				},
				{
					duration: duration[4],
					easing: readEasing("--ease-in-out"),
					pseudoElement: "::view-transition-new(root)",
				},
			);
		})
		.catch(() => {
			// A skipped transition (for example a hidden tab) still ends with the theme applied.
		});
}
