import * as lazy from "motion/react-m";
import { useEffect, useState } from "react";
import { buttonVariants } from "#/components/ui/actions/button-variants";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import {
	duration,
	ease,
	onMotionPreferenceChange,
	setMotionPreference,
} from "#/lib/motion";
import type { KitSection } from "../registry";

function readReduced(): boolean {
	return document.documentElement.dataset.motion === "reduce";
}

function Layout() {
	const [atEnd, setAtEnd] = useState(false);
	const [reduced, setReduced] = useState(false);

	useEffect(() => {
		setReduced(readReduced());
		return onMotionPreferenceChange((preference) =>
			setReduced(preference === "reduce"),
		);
	}, []);

	return (
		<div className="ks-stack">
			<div className="ks-cluster">
				<button
					type="button"
					className={buttonVariants({ variant: "secondary" })}
					data-testid="layout-move"
					onClick={() => setAtEnd((value) => !value)}
				>
					<span>{m.kit_layout_move()}</span>
				</button>
				<span className="t-sm text-fg-3">{m.kit_layout_move_note()}</span>
			</div>
			<div
				className={cn(
					"kit-layout__track flex",
					atEnd ? "justify-end" : "justify-start",
				)}
			>
				<lazy.div
					className="kit-layout__dot"
					data-testid="layout-dot"
					layout
					transition={{ duration: duration[3] / 1000, ease: [...ease.out] }}
				/>
			</div>
			<div className="ks-cluster">
				<button
					type="button"
					className={buttonVariants({ variant: "secondary" })}
					aria-pressed={reduced}
					data-testid="reduce-motion"
					onClick={() => setMotionPreference(reduced ? "auto" : "reduce")}
				>
					<span>{m.kit_layout_reduce()}</span>
				</button>
				<span className="t-sm text-fg-3">{m.kit_layout_reduce_note()}</span>
			</div>
		</div>
	);
}

export const kitSection: KitSection = {
	id: "layout",
	order: 55,
	titleKey: m.kit_layout_title,
	descKey: m.kit_layout_desc,
	Section: Layout,
};
