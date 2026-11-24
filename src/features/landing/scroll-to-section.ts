/**
 * Brings a landing section into view and puts focus on its heading, so keyboard and
 * screen-reader users arrive where the page does. The scroll is smooth only when the visitor
 * has not asked for reduced motion, in the system or in the app's own setting.
 */
export function scrollToSection(id: string): void {
	const section = document.getElementById(id);
	if (!section) return;
	const reduced =
		document.documentElement.dataset.motion === "reduce" ||
		window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	section.scrollIntoView({
		behavior: reduced ? "auto" : "smooth",
		block: "start",
	});
	const heading = section.querySelector<HTMLElement>("h2");
	if (heading) {
		heading.setAttribute("tabindex", "-1");
		heading.focus({ preventScroll: true });
	}
}
