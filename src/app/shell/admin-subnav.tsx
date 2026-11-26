import { useEffect, useRef, useState } from "react";
import { Icon } from "#/components/icon/icon";
import { m } from "#/i18n/paraglide/messages.js";
import { AppLink } from "../app-link";
import { adminNav } from "../route-manifest";
import { navLabel } from "../route-titles";
import { useActiveNavId } from "./nav-link";

function reducedMotion(): boolean {
	return (
		document.documentElement.dataset.motion === "reduce" ||
		window.matchMedia("(prefers-reduced-motion: reduce)").matches
	);
}

/**
 * The admin strip, shown only below 768 px where the sidebar's admin group is hidden. When the
 * links overflow it shows faded edges and scroll buttons on the side that has more; keyboard
 * users reach every link with Tab, and the current link is scrolled into view.
 */
export function AdminSubnav() {
	const list = useRef<HTMLDivElement>(null);
	const active = useActiveNavId();
	const [edges, setEdges] = useState({ start: false, end: false });

	useEffect(() => {
		const node = list.current;
		if (!node) return;
		const sync = () => {
			const max = node.scrollWidth - node.clientWidth;
			setEdges({ start: node.scrollLeft > 2, end: max - node.scrollLeft > 2 });
		};
		const current = node.querySelector<HTMLElement>('[aria-current="page"]');
		if (current && node.clientWidth) {
			const left = current.offsetLeft;
			const right = left + current.offsetWidth;
			if (
				left < node.scrollLeft ||
				right > node.scrollLeft + node.clientWidth
			) {
				node.scrollLeft = Math.max(0, left - 32);
			}
		}
		sync();
		node.addEventListener("scroll", sync, { passive: true });
		const observer = new ResizeObserver(sync);
		observer.observe(node);
		return () => {
			node.removeEventListener("scroll", sync);
			observer.disconnect();
		};
	}, []);

	const step = (direction: 1 | -1) =>
		list.current?.scrollBy({
			left: direction * Math.max(120, (list.current?.clientWidth ?? 0) * 0.7),
			behavior: reducedMotion() ? "auto" : "smooth",
		});

	return (
		<nav
			className={`admin-subnav${edges.start ? " has-start" : ""}${edges.end ? " has-end" : ""}`}
			aria-label={m.common_a11y_admin_nav()}
		>
			<div className="admin-subnav__inner">
				{/* Pointer-only helpers: keyboard users reach every link with Tab. */}
				<button
					type="button"
					className="admin-subnav__btn admin-subnav__btn--prev"
					tabIndex={-1}
					aria-hidden="true"
					onClick={() => step(-1)}
				>
					<Icon name="chevron-left" size={16} />
				</button>
				<div ref={list} className="tabs admin-subnav__list">
					{adminNav.map((item) => (
						<AppLink
							key={item.id}
							href={item.route}
							className="tab"
							aria-current={active === item.id ? "page" : undefined}
						>
							<Icon name={item.icon} size={16} />
							<span>{navLabel(item)}</span>
						</AppLink>
					))}
				</div>
				<button
					type="button"
					className="admin-subnav__btn admin-subnav__btn--next"
					tabIndex={-1}
					aria-hidden="true"
					onClick={() => step(1)}
				>
					<Icon name="chevron-right" size={16} />
				</button>
			</div>
		</nav>
	);
}
