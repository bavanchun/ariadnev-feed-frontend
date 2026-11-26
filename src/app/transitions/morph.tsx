import {
	type ComponentPropsWithoutRef,
	useCallback,
	useEffect,
	useRef,
} from "react";

const named = new Set<HTMLElement>();

/** Removes every name set for the last navigation. */
export function clearMorphs(): void {
	for (const element of named) element.style.viewTransitionName = "";
	named.clear();
}

/** Names one element for the next transition; `clearMorphs` takes the names away again. */
function nameElement(element: HTMLElement, name: string): void {
	element.style.viewTransitionName = name;
	named.add(element);
}

/**
 * Returns a ref callback that names its element `name` for the next view transition, so the
 * element on the old page and the element on the new page, which share the name, morph into
 * each other. Use it on the title or card a list item shares with its detail screen. The name
 * is cleared after the navigation settles, and a name can only exist once on a page.
 */
export function useMorph(name: string | null | undefined) {
	return useCallback(
		(element: HTMLElement | null) => {
			if (element && name) nameElement(element, name);
		},
		[name],
	);
}

/**
 * A wrapper that is the shared element of a morph. The source side names itself the moment it
 * is pressed, so the browser captures it before the page changes; the target side is named on
 * mount, before the new page is captured.
 */
export function Morph({
	name,
	nameOnMount = true,
	onPointerDownCapture,
	...props
}: ComponentPropsWithoutRef<"div"> & { name: string; nameOnMount?: boolean }) {
	const ref = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const element = ref.current;
		if (element && nameOnMount) nameElement(element, name);
		return () => {
			if (element) {
				element.style.viewTransitionName = "";
				named.delete(element);
			}
		};
	}, [name, nameOnMount]);
	return (
		<div
			{...props}
			ref={ref}
			onPointerDownCapture={(event) => {
				nameElement(event.currentTarget, name);
				onPointerDownCapture?.(event);
			}}
		/>
	);
}
