// Documentation fixture for /kit: `/kit?open=menu` shows one layer already open, so a screenshot
// or an accessibility check can look at it without clicking. Nothing in the product reads it.

import { useEffect, useState } from "react";

export type OpenLayer =
	| "menu"
	| "popover"
	| "tooltip"
	| "dialog"
	| "sheet"
	| "toast";

/** The layer named by `?open=` once the page is in the browser; null on the server and without it. */
export function useOpenInPlace(): OpenLayer | null {
	const [layer, setLayer] = useState<OpenLayer | null>(null);
	useEffect(() => {
		setLayer(
			new URLSearchParams(window.location.search).get(
				"open",
			) as OpenLayer | null,
		);
	}, []);
	return layer;
}
