import { type ElementType, type ReactNode, useEffect, useRef } from "react";
import { cn } from "#/lib/cn";
import { useMotionReduced } from "./use-reduced-motion";

/**
 * The one soft light source of a hero area. It follows the pointer through `--mx` and `--my`,
 * which the `hero-light` utility reads; under reduced motion it stays where it is.
 */
export function HeroLight({
	as: Tag = "div",
	className,
	children,
}: {
	as?: ElementType;
	className?: string;
	children?: ReactNode;
}) {
	const ref = useRef<HTMLElement>(null);
	const reduced = useMotionReduced();
	useEffect(() => {
		const element = ref.current;
		if (!element || reduced) return;
		let frame = 0;
		const move = (event: PointerEvent) => {
			if (frame) return;
			frame = requestAnimationFrame(() => {
				frame = 0;
				const box = element.getBoundingClientRect();
				element.style.setProperty(
					"--mx",
					`${(((event.clientX - box.left) / box.width) * 100).toFixed(1)}%`,
				);
				element.style.setProperty(
					"--my",
					`${(((event.clientY - box.top) / box.height) * 100).toFixed(1)}%`,
				);
			});
		};
		element.addEventListener("pointermove", move);
		return () => {
			element.removeEventListener("pointermove", move);
			cancelAnimationFrame(frame);
		};
	}, [reduced]);
	return (
		<Tag ref={ref} className={cn("hero-light", className)}>
			{children}
		</Tag>
	);
}
